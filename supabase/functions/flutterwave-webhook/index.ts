import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, verif-hash",
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const FLUTTERWAVE_SECRET_KEY = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
    const secretHash = Deno.env.get("FLUTTERWAVE_WEBHOOK_SECRET") || FLUTTERWAVE_SECRET_KEY;

    // Verify webhook signature
    const signature = req.headers.get("verif-hash");
    if (!signature || signature !== secretHash) {
      console.error("Invalid webhook signature");
      return new Response(
        JSON.stringify({ error: "Invalid signature" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const payload = await req.json();
    console.log("Webhook payload:", JSON.stringify(payload));

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Handle different event types
    if (payload.event === "charge.completed" && payload.data.status === "successful") {
      const { tx_ref, id: transactionId, amount, currency } = payload.data;
      const orderId = payload.data.meta?.order_id;

      if (!orderId) {
        // Try to extract order ID from tx_ref (format: FXM-{orderId}-{timestamp})
        const txRefParts = tx_ref?.split("-");
        if (txRefParts && txRefParts.length >= 2) {
          const extractedOrderId = txRefParts[1];
          
          // Verify the transaction with Flutterwave
          const verifyResponse = await fetch(
            `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
            {
              headers: {
                "Authorization": `Bearer ${FLUTTERWAVE_SECRET_KEY}`,
              },
            }
          );

          const verifyData = await verifyResponse.json();
          
          if (verifyData.status === "success" && verifyData.data.status === "successful") {
            // Update order payment status
            const { error: updateError } = await supabase
              .from("orders")
              .update({
                payment_status: "paid",
                status: "confirmed",
              })
              .eq("id", extractedOrderId);

            if (updateError) {
              console.error("Error updating order:", updateError);
            } else {
              console.log(`Order ${extractedOrderId} marked as paid`);
            }
          }
        }
      } else {
        // Verify and update using the order_id from meta
        const verifyResponse = await fetch(
          `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
          {
            headers: {
              "Authorization": `Bearer ${FLUTTERWAVE_SECRET_KEY}`,
            },
          }
        );

        const verifyData = await verifyResponse.json();
        
        if (verifyData.status === "success" && verifyData.data.status === "successful") {
          const { error: updateError } = await supabase
            .from("orders")
            .update({
              payment_status: "paid",
              status: "confirmed",
            })
            .eq("id", orderId);

          if (updateError) {
            console.error("Error updating order:", updateError);
          } else {
            console.log(`Order ${orderId} marked as paid`);
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ received: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: "Webhook processing failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
