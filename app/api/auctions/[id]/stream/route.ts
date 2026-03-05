import { NextRequest } from "next/server";
import { getAuction, subscribe } from "@/lib/store";

export const dynamic = "force-dynamic";
// Keep the function alive for long-polling SSE connections
export const maxDuration = 300;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const auction = getAuction(id);
  if (!auction) {
    return new Response(JSON.stringify({ error: "Not found." }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send current state immediately on connect
      const initial = `data: ${JSON.stringify({ type: "init", auction })}\n\n`;
      controller.enqueue(encoder.encode(initial));

      // Subscribe to future events
      const unsubscribe = subscribe(id, (event) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );
          // Close stream once auction ends so the client knows to stop
          if (event.type === "ended") {
            controller.close();
          }
        } catch {
          // controller already closed
        }
      });

      // Heartbeat every 15s to prevent proxy timeouts
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
          unsubscribe();
        }
      }, 15000);

      // Cleanup when client disconnects
      _req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
