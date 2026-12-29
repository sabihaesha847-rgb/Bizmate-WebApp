import {z} from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.'),
    businessName: z.string().trim().min(2, 'Enter your business name.'),
    email: z.string().trim().email('Enter a valid business email.'),
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    confirmPassword: z.string().min(6, 'Confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const invoiceSchema = z.object({
  customer: z.string().trim().min(2, 'Customer name is required.'),
  phone: z.string().trim().optional(),
  due: z.string().min(1, 'Select a due date.'),
  total: z.coerce
    .number()
    .finite('Enter a valid amount.')
    .positive('Amount must be greater than 0.'),
  paymentMethod: z.string().trim().min(1, 'Select payment method.'),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required.'),
  category: z.string().trim().min(2, 'Category is required.'),
  supplier: z.string().trim().optional(),
  qty: z.coerce.number().int('Enter a whole number.').min(0, 'Stock cannot be negative.'),
  min: z.coerce.number().int('Enter a whole number.').min(1, 'Minimum level must be at least 1.'),
  cost: z.coerce.number().positive('Unit cost must be greater than 0.'),
});

export const leadSchema = z.object({
  name: z.string().trim().min(2, 'Lead or business name is required.'),
  contact: z.string().trim().optional(),
  source: z.string().min(1, 'Select a lead source.'),
  value: z.coerce.number().positive('Potential value must be greater than 0.'),
  followup: z.string().min(1, 'Pick a follow-up date.'),
  notes: z.string().trim().optional(),
});

export const complaintSchema = z.object({
  customer: z.string().trim().min(2, 'Customer name is required.'),
  subject: z.string().trim().min(3, 'Enter a concise subject.'),
  category: z.string().min(1, 'Select a category.'),
  priority: z.enum(['Urgent', 'Medium', 'Low']),
  message: z.string().trim().min(10, 'Provide at least 10 characters of context.'),
});

export const pricingSchema = z.object({
  productName: z.string().trim().min(2, 'Enter a product name.'),
  fixedCost: z.coerce.number().min(0, 'Fixed cost cannot be negative.'),
  variableCost: z.coerce.number().min(0, 'Variable cost cannot be negative.'),
  marginPct: z.coerce
    .number()
    .min(1, 'Margin must be at least 1%.')
    .max(94, 'Margin must be below 95%.'),
  expectedQty: z.coerce.number().int('Enter a whole quantity.').min(1, 'Quantity must be at least 1.'),
});

export const settingsProfileSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required.'),
  businessSubtitle: z.string().trim().min(2, 'Business label is required.'),
  ownerName: z.string().trim().min(2, 'Owner name is required.'),
  ownerRole: z.string().trim().min(2, 'Role is required.'),
  ownerEmail: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().min(6, 'Enter a valid phone number.'),
  address: z.string().trim().min(4, 'Enter your business address.'),
});

export const walkthroughSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  email: z.string().trim().email('Please enter a valid business email address.'),
  company: z.string().trim().optional(),
  message: z.string().trim().optional(),
});
