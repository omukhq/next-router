import * as z from 'zod';

/** The products page's search part; the server and the browser read it the same way. */
export const ProductSearch = z.object({
  page: z.coerce.number().int().positive().default(1),
  sort: z.enum(['newest', 'price']).default('newest'),
  q: z.string().optional(),
  tag: z.union([z.string(), z.array(z.string())]).optional(),
});
