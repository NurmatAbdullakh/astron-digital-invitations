import "server-only";

import { getDatabasePool } from "@/server/db/pool";
import { getOrderDetail, orderSummary, searchOrders } from "./repository";

export const adminSearchOrders = (query: string, status?: string) => searchOrders(getDatabasePool(), query, status);
export const adminOrderDetail = (orderId: string) => getOrderDetail(getDatabasePool(), orderId);
export const adminOrderSummary = () => orderSummary(getDatabasePool());
