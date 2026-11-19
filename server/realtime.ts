import { Response } from 'express';

interface SseClient {
  id: string;
  res: Response;
}

class RealtimeBroadcaster {
  private clients: SseClient[] = [];

  public addClient(id: string, res: Response) {
    this.clients.push({ id, res });

    // Send initial handshake
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`);

    res.on('close', () => {
      this.removeClient(id);
    });
  }

  public removeClient(id: string) {
    this.clients = this.clients.filter(c => c.id !== id);
  }

  public getActiveCount(): number {
    return this.clients.length;
  }

  public broadcast(event: string, payload: any) {
    const data = JSON.stringify({ event, payload, timestamp: Date.now() });
    for (const client of this.clients) {
      try {
        client.res.write(`event: ${event}\ndata: ${data}\n\n`);
      } catch (err) {
        console.warn(`Failed to push to client ${client.id}`, err);
      }
    }
  }
}

export const realtimeHub = new RealtimeBroadcaster();
