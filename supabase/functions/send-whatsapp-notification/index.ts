import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface NotificationRequest {
  phone: string;
  message: string;
  type: 'activation' | 'reminder' | 'payment';
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Missing environment variables");
      return new Response(
        JSON.stringify({ error: "Configuracao do servidor incompleta" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("No authorization header");
      return new Response(
        JSON.stringify({ error: "Nao autorizado" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "Sessao invalida" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { phone, message, type }: NotificationRequest = await req.json();

    if (!phone || !message) {
      return new Response(
        JSON.stringify({ error: "Telefone e mensagem sao obrigatorios" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const callmebotApiKey = Deno.env.get("CALLMEBOT_API_KEY");

    if (!callmebotApiKey) {
      console.error("CALLMEBOT_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Configuracao do CallMeBot pendente" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const cleanPhone = phone.replace(/\D/g, '');
    const encodedMessage = encodeURIComponent(message);

    const callmebotUrl = `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${encodedMessage}&apikey=${callmebotApiKey}`;

    console.log("\n=== ENVIANDO NOTIFICACAO WHATSAPP ===");
    console.log("Tipo:", type);
    console.log("Telefone:", cleanPhone);
    console.log("Usuario:", user.email);
    console.log("Data/Hora:", new Date().toISOString());

    try {
      const response = await fetch(callmebotUrl);
      const responseText = await response.text();

      console.log("Resposta CallMeBot:", responseText);
      console.log("Status:", response.status);
      console.log("=====================================\n");

      if (!response.ok) {
        throw new Error(`CallMeBot error: ${responseText}`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Notificacao enviada com sucesso via WhatsApp",
          phone: cleanPhone,
          type,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    } catch (error) {
      console.error("Erro ao enviar via CallMeBot:", error);
      throw error;
    }
  } catch (error) {
    console.error("Error sending notification:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Erro ao enviar notificacao"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});