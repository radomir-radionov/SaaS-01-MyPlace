import {
  createCatalogItemRouteHandlers,
} from "@/app/api/_lib/catalog-item-route";
import { insertProductSchema } from "@/domains/business/schemas";
import {
  getProductById,
  updateProduct,
  deleteProduct,
  setProductStatus,
} from "@/domains/business/server";

export const { GET, PUT, DELETE } = createCatalogItemRouteHandlers({
  kind: "product",
  label: "product",
  parseUpdates: (body) => insertProductSchema.partial().parse(body),
  getById: getProductById,
  update: updateProduct,
  setStatus: setProductStatus,
  deleteById: deleteProduct,
});
