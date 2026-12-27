import { z } from 'zod';
export const profileSchema=z.object({display_name:z.string().trim().min(2,'Display name must have at least 2 characters.').max(100),agency_name:z.string().trim().max(150).default('')});
