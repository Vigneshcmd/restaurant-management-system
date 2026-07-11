// AI-Powered Kitchen & Analytics SaaS — Real-Time WebSocket Dispatcher (Socket.io)
// Location: /server/socket.ts

import { Server as SocketServer } from "socket.io";
import { Server as HttpServer } from "http";

let io: SocketServer | null = null;

export function initializeWebSocketServer(httpServer: HttpServer) {
  io = new SocketServer(httpServer, {
    cors: {
      origin: "*", // allow development iframe interfaces
      methods: ["GET", "POST", "PUT"]
    }
  });

  io.on("connection", (socket) => {
    console.log(`Operational terminal client connected to network: ${socket.id}`);

    socket.on("join-dashboard", () => {
      socket.join("restaurant-operations");
      console.log(`Socket client ${socket.id} joined general kitchen operations loop.`);
    });

    socket.on("disconnect", () => {
      console.log(`Operational terminal disconnected: ${socket.id}`);
    });
  });

  return io;
}

// Global hook to dispatch real-time events seamlessly across route controllers
export const liveEvents = {
  broadcastOrderStatusUpdate(orderId: string, status: string, orderData: any) {
    if (io) {
      io.to("restaurant-operations").emit("order-status-changed", {
        orderId,
        status,
        orderData
      });
      console.log(`[Socket] Broadcasted order status update event for Order #${orderId}`);
    }
  },

  broadcastNewOrderPlaced(order: any) {
    if (io) {
      io.to("restaurant-operations").emit("new-order-received", order);
      console.log(`[Socket] Broadcasted new instant order placement for Table ${order.tableNumber}`);
    }
  },

  broadcastInventoryThresholdAlert(ingredientId: string, ingredientName: string, currentStock: number) {
    if (io) {
      io.to("restaurant-operations").emit("inventory-threshold-warning", {
        ingredientId,
        ingredientName,
        currentStock
      });
      console.log(`[Socket] Broadcasted low raw stock warning for ${ingredientName}`);
    }
  }
};
