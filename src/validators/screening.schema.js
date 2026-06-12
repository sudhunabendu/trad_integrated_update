import Joi from "joi";
const country = Joi.string().length(2).uppercase();
export const partySchema = Joi.object({
  party_id: Joi.string().optional(),
  party_reference_id: Joi.string().optional(),
  name: Joi.string().min(1).required(),
  address: Joi.object({
    country: country.required(),
    city: Joi.string().allow("").optional(),
    street: Joi.string().allow("").optional(),
  }).required(),
  request_id: Joi.string().optional(),
});
export const productSchema = Joi.object({
  transaction_line_id: Joi.string().optional(),
  product_id: Joi.string().optional(),
  htn: Joi.string().allow("").optional(),
  description: Joi.string().allow("").optional(),
  country_of_origin: country.optional(),
  country_of_export: country.optional(),
  country_of_import: country.optional(),
  request_id: Joi.string().optional(),
}).or("htn", "description");
export const transactionSchema = Joi.object({
  transaction_id: Joi.string().required(),
  transaction_reference_id: Joi.string().optional(),
  request_id: Joi.string().optional(),
  parties: Joi.array()
    .items(partySchema.fork(["request_id"], (s) => s.optional()))
    .default([]),
  products: Joi.array()
    .items(
      productSchema
        .fork(["request_id"], (s) => s.optional())
        .keys({ transaction_line_id: Joi.string().required() }),
    )
    .default([]),
});
export const asyncScreeningSchema = Joi.object({
  subject_type: Joi.string()
    .valid("party", "product", "transaction")
    .required(),
  payload: Joi.object().required(),
  request_id: Joi.string().optional(),
});
