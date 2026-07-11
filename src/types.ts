export type UserRole = 'Admin' | 'Manager' | 'Chef' | 'Cashier' | 'Customer';

export interface Restaurant {
  id: string;
  name: string;
  logo?: string;
  address?: string;
  email?: string;
  phone?: string;
  type?: string;
  ownerName?: string;
  subscriptionStatus?: string;
  createdAt?: string;
  isActive: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string;
  passwordHash?: string;
  restaurantId?: string;
  restaurant?: Restaurant;
  permissions?: string[];
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  icon?: string;
  restaurantId?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  image: string;
  isAvailable: boolean;
  costPrice?: number;
  sellingPrice?: number;
  profitMargin?: number; // profit margin as percentage, e.g. 65%
  estimatedProfit?: number;
  restaurantId?: string;
}

export type OrderStatus = 'Placed' | 'Preparing' | 'Ready' | 'Served' | 'Paid' | 'Cancelled';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

export interface Order {
  id: string;
  tableNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  taxGst: number;
  total: number;
  timestamp: string;
  customerName?: string;
  restaurantId?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  tableNumber: string;
  method: 'Cash' | 'UPI' | 'Card';
  subtotal: number;
  taxGst: number;
  total: number;
  timestamp: string;
  restaurantId?: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minimumThreshold: number;
  unitCost?: number;
  restaurantId?: string;
}

export interface MenuItemIngredient {
  menuItemId: string;
  ingredientId: string;
  quantityNeeded: number; // e.g., 0.3 for 300g per portion
}

export interface AIPrediction {
  id: string;
  date: string;
  predictedDemand: Record<string, number>; // menuItemId -> predicted sales volume
  predictedIngredients: Record<string, number>; // ingredientId -> predicted weight/volume needed
  estimatedSavings: number; // in local currency
  recommendations: string[];
  restaurantId?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  timestamp: string;
  restaurantId?: string;
}

export interface CustomerFeedback {
  id: string;
  rating: number; // 1 to 5
  foodQuality: number; // 1 to 5
  serviceQuality: number; // 1 to 5
  comments?: string;
  orderId?: string;
  timestamp: string;
  restaurantId?: string;
}

export interface RestaurantTable {
  id: string;
  tableNumber: string;
  seats: number;
  status: 'Available' | 'Occupied' | 'Reserved';
  restaurantId: string;
}
