import {
  createCatalogItemRouteHandlers,
} from "@/app/api/_lib/catalog-item-route";
import { insertServiceSchema } from "@/domains/business/schemas";
import {
  getServiceById,
  updateService,
  deleteService,
  setServiceStatus,
} from "@/domains/business/server";

export const { GET, PUT, DELETE } = createCatalogItemRouteHandlers({
  kind: "service",
  label: "service",
  parseUpdates: (body) => insertServiceSchema.partial().parse(body),
  getById: getServiceById,
  update: updateService,
  setStatus: setServiceStatus,
  deleteById: deleteService,
});
