import { supabase } from '../lib/supabase';

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  monthly_price: number;
  annual_price: number;
  trial_days: number;
  features: {
    max_customers: number | null;
    max_users: number | null;
    features: Record<string, any>;
  };
  active: boolean;
}

export interface Subscription {
  id: string;
  store_id: string;
  plan_id: string;
  status: 'active' | 'trialing' | 'cancelled' | 'expired' | 'past_due';
  billing_period: 'monthly' | 'annual';
  current_period_start: string;
  current_period_end: string;
  trial_start: string | null;
  trial_end: string | null;
  cancelled_at: string | null;
  plan: SubscriptionPlan;
}

export interface Invoice {
  id: string;
  subscription_id: string;
  store_id: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  due_date: string;
  paid_at: string | null;
  payment_method: string | null;
  invoice_number: string;
  notes: string | null;
  created_at: string;
}

export const subscriptionService = {
  async getPlans(): Promise<SubscriptionPlan[]> {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('active', true)
      .order('monthly_price', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async getCurrentSubscription(storeId: string): Promise<Subscription | null> {
    const { data, error } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .eq('store_id', storeId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async createSubscription(
    storeId: string,
    planId: string,
    billingPeriod: 'monthly' | 'annual'
  ): Promise<Subscription> {
    const plan = await this.getPlanById(planId);
    if (!plan) throw new Error('Plano não encontrado');

    const now = new Date();
    const trialEnd = plan.trial_days > 0 ? new Date(now.getTime() + plan.trial_days * 24 * 60 * 60 * 1000) : null;
    const periodEnd = new Date(now);

    if (billingPeriod === 'annual') {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    const { data, error } = await supabase
      .from('subscriptions')
      .upsert({
        store_id: storeId,
        plan_id: planId,
        status: plan.trial_days > 0 ? 'trialing' : 'active',
        billing_period: billingPeriod,
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        trial_start: trialEnd ? now.toISOString() : null,
        trial_end: trialEnd ? trialEnd.toISOString() : null,
      })
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .single();

    if (error) throw error;

    if (plan.monthly_price > 0 && plan.trial_days === 0) {
      await this.createInvoice(data.id, storeId, billingPeriod === 'monthly' ? plan.monthly_price : plan.annual_price);
    }

    return data;
  },

  async upgradePlan(
    subscriptionId: string,
    newPlanId: string,
    billingPeriod: 'monthly' | 'annual'
  ): Promise<void> {
    const plan = await this.getPlanById(newPlanId);
    if (!plan) throw new Error('Plano não encontrado');

    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*, plan:subscription_plans(*)')
      .eq('id', subscriptionId)
      .single();

    if (subError) throw subError;

    const now = new Date();
    const periodEnd = new Date(now);

    if (billingPeriod === 'annual') {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    const { error } = await supabase
      .from('subscriptions')
      .update({
        plan_id: newPlanId,
        billing_period: billingPeriod,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        trial_start: null,
        trial_end: null,
      })
      .eq('id', subscriptionId);

    if (error) throw error;

    if (plan.monthly_price > 0) {
      await this.createInvoice(
        subscriptionId,
        subscription.store_id,
        billingPeriod === 'monthly' ? plan.monthly_price : plan.annual_price
      );
    }
  },

  async cancelSubscription(subscriptionId: string): Promise<void> {
    const { error } = await supabase
      .from('subscriptions')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', subscriptionId);

    if (error) throw error;
  },

  async reactivateSubscription(subscriptionId: string): Promise<void> {
    const { error } = await supabase
      .from('subscriptions')
      .update({
        status: 'active',
        cancelled_at: null,
      })
      .eq('id', subscriptionId);

    if (error) throw error;
  },

  async createInvoice(
    subscriptionId: string,
    storeId: string,
    amount: number
  ): Promise<Invoice> {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    const { data, error } = await supabase
      .from('invoices')
      .insert({
        subscription_id: subscriptionId,
        store_id: storeId,
        amount,
        status: 'pending',
        due_date: dueDate.toISOString().split('T')[0],
        invoice_number: invoiceNumber,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getInvoices(storeId: string): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async payInvoice(invoiceId: string, paymentMethod: string): Promise<void> {
    const { error } = await supabase
      .from('invoices')
      .update({
        status: 'paid',
        paid_at: new Date().toISOString(),
        payment_method: paymentMethod,
      })
      .eq('id', invoiceId);

    if (error) throw error;
  },

  async getPlanById(planId: string): Promise<SubscriptionPlan | null> {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .eq('active', true)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async checkCustomerLimit(storeId: string): Promise<{ canCreate: boolean; current: number; limit: number | null }> {
    const subscription = await this.getCurrentSubscription(storeId);
    if (!subscription) {
      return { canCreate: false, current: 0, limit: 0 };
    }

    const { count, error } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true })
      .eq('store_id', storeId);

    if (error) throw error;

    const limit = subscription.plan.features.max_customers;
    const current = count || 0;

    if (limit === null) {
      return { canCreate: true, current, limit: null };
    }

    return {
      canCreate: current < limit,
      current,
      limit,
    };
  },

  async checkUserLimit(storeId: string): Promise<{ canCreate: boolean; current: number; limit: number | null }> {
    const subscription = await this.getCurrentSubscription(storeId);
    if (!subscription) {
      return { canCreate: false, current: 0, limit: 0 };
    }

    const limit = subscription.plan.features.max_users;
    const current = 1;

    if (limit === null) {
      return { canCreate: true, current, limit: null };
    }

    return {
      canCreate: current < limit,
      current,
      limit,
    };
  },

  async hasFeature(storeId: string, featureName: string): Promise<boolean> {
    const subscription = await this.getCurrentSubscription(storeId);
    if (!subscription) return false;

    const feature = subscription.plan.features.features[featureName];
    return !!feature;
  },

  async getFeatureValue(storeId: string, featureName: string): Promise<any> {
    const subscription = await this.getCurrentSubscription(storeId);
    if (!subscription) return null;

    return subscription.plan.features.features[featureName] || null;
  },
};
