import { z } from "zod";

export const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    email: z.string().trim().email("Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{7,20}$/, "Enter a valid phone number")
      .optional()
      .or(z.literal("")),
    role: z.enum(["tourist", "provider"]).default("tourist"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const bookingSchema = z.object({
  listingId: z.string().uuid("Invalid listing selected"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid visit date"),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid check-out date")
    .optional()
    .or(z.literal("")),
  quantity: z.coerce.number().int().min(1, "Minimum quantity is 1").max(50),
  rateTier: z.enum(["international", "resident"]).default("international"),
  guestName: z.string().trim().min(2, "Full name is required").max(120),
  guestEmail: z.string().trim().email("Valid email address is required"),
  guestPhone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, "Enter a valid contact phone number"),
  specialRequests: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const businessProfileSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(140),
  tagline: z.string().trim().max(180).optional().or(z.literal("")),
  description: z.string().trim().min(20, "Provide at least 20 characters describing your business").max(3000),
  businessType: z.enum(["company", "independent_guide", "lodge", "operator", "restaurant", "transport"]),
  registrationNumber: z.string().trim().max(80).optional().or(z.literal("")),
  contactEmail: z.string().trim().email("Valid business email required"),
  contactPhone: z.string().trim().regex(/^[+\d\s()-]{7,20}$/, "Valid business phone required"),
  websiteUrl: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  address: z.string().trim().min(3, "Address in Livingstone / Victoria Falls required").max(200),
});

export const listingSchema = z
  .object({
    title: z.string().trim().min(5, "Title must be at least 5 characters").max(140),
    summary: z.string().trim().min(15, "Summary must be at least 15 characters").max(280),
    description: z.string().trim().min(30, "Description must be at least 30 characters").max(5000),
    categoryId: z.string().uuid("Select a service category"),
    subcategoryId: z.string().uuid().optional().or(z.literal("")),
    pricingUnit: z.enum(["per_person", "per_night", "per_group", "flat"]),
    basePrice: z.coerce.number().min(1, "Base price must be at least $1").max(100000),
    residentPrice: z
      .union([z.literal(""), z.coerce.number().min(0).max(100000)])
      .optional(),
    minGuests: z.coerce.number().int().min(1).max(100).default(1),
    maxGuests: z.coerce.number().int().min(1).max(200).default(10),
    durationLabel: z.string().trim().max(80).optional().or(z.literal("")),
    locationArea: z.string().trim().min(2, "Location area is required").max(140),
    meetingPoint: z.string().trim().max(200).optional().or(z.literal("")),
    highlights: z.string().optional().or(z.literal("")),
    inclusions: z.string().optional().or(z.literal("")),
    exclusions: z.string().optional().or(z.literal("")),
    cancellationPolicy: z.string().trim().min(5).max(500),
  })
  .refine((data) => data.maxGuests >= data.minGuests, {
    message: "Maximum guests must be greater than or equal to minimum guests",
    path: ["maxGuests"],
  });

export const reviewSchema = z.object({
  bookingId: z.string().uuid("Invalid booking"),
  listingId: z.string().uuid("Invalid listing"),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Review headline is required").max(120),
  comment: z.string().trim().min(10, "Please share at least 10 characters").max(2000),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens"),
  description: z.string().trim().max(300),
  iconName: z.string().trim().max(40).default("compass"),
});

export const categoryRequestSchema = z.object({
  parentCategoryId: z.string().uuid().optional().or(z.literal("")),
  proposedName: z.string().trim().min(2, "Category name is required").max(80),
  justification: z.string().trim().min(15, "Explain why this category helps visitors").max(600),
});

export const itinerarySchema = z.object({
  title: z.string().trim().min(3, "Itinerary title is required").max(120),
  startDate: z.string().optional().or(z.literal("")),
  endDate: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const messageSchema = z.object({
  bookingId: z.string().uuid(),
  body: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export const complaintSchema = z.object({
  bookingId: z.string().uuid().optional().or(z.literal("")),
  subject: z.string().trim().min(5).max(150),
  description: z.string().trim().min(15).max(2000),
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}
