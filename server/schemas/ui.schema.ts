/**
 * Zod Schema for UI Document
 *
 * This defines the RULES for what AI must return.
 * If AI response doesn't match these rules, it gets rejected.
 */

import { z } from 'zod';

// ===========================================
// STYLE SCHEMA (CSS properties as object)
// ===========================================

const StyleSchema = z.record(z.string(), z.any());

// ===========================================
// BLOCK SCHEMAS (one for each block type)
// ===========================================

// 1. HEADER block
const HeaderBlockSchema = z.object({
  id: z.string(),
  type: z.literal('header'),
  name: z.string(),
  tagline: z.string().optional(),
  containerStyle: StyleSchema.optional(),
  nameStyle: StyleSchema.optional(),
  taglineStyle: StyleSchema.optional(),
});

// 2. BIO/TEXT block
const BioBlockSchema = z.object({
  id: z.string(),
  type: z.literal('bio'),
  content: z.string(),
  style: StyleSchema.optional(),
});

// 3. TAGS block
const TagsBlockSchema = z.object({
  id: z.string(),
  type: z.literal('tags'),
  items: z.array(z.string()),
  containerStyle: StyleSchema.optional(),
  tagStyle: StyleSchema.optional(),
});

// 4. CARD block
const CardBlockSchema = z.object({
  id: z.string(),
  type: z.literal('card'),
  title: z.string().optional(),
  content: z.string().optional(),
  containerStyle: StyleSchema.optional(),
  titleStyle: StyleSchema.optional(),
  contentStyle: StyleSchema.optional(),
});

// 5. LINKS block
const LinkItemSchema = z.object({
  text: z.string(),
  url: z.string().optional(),
  style: StyleSchema.optional(),
});

const LinksBlockSchema = z.object({
  id: z.string(),
  type: z.literal('links'),
  items: z.array(LinkItemSchema),
  containerStyle: StyleSchema.optional(),
});

// 6. SOCIAL block
const SocialLinkSchema = z.object({
  platform: z.string(),
  url: z.string().optional(),
  style: StyleSchema.optional(),
});

const SocialBlockSchema = z.object({
  id: z.string(),
  type: z.literal('social'),
  links: z.array(SocialLinkSchema),
  containerStyle: StyleSchema.optional(),
});

// 7. GRID block (contains ONLY card children)
const GridBlockSchema = z.object({
  id: z.string(),
  type: z.literal('grid'),
  columns: z.number().optional(),
  containerStyle: StyleSchema.optional(),
  children: z.array(CardBlockSchema).optional(),
});

// 8. TEXT block (same structure as bio)
const TextBlockSchema = z.object({
  id: z.string(),
  type: z.literal('text'),
  content: z.string(),
  style: StyleSchema.optional(),
});

// 9. SECTION block (title + children)
const SectionBlockSchema = z.object({
  id: z.string(),
  type: z.literal('section'),
  title: z.string().optional(),
  containerStyle: StyleSchema.optional(),
  titleStyle: StyleSchema.optional(),
  children: z.array(z.lazy(() => BlockSchema)).optional(),
});

// 10. DIVIDER block
const DividerBlockSchema = z.object({
  id: z.string(),
  type: z.literal('divider'),
  style: StyleSchema.optional(),
});

// 11. SPACER block
const SpacerBlockSchema = z.object({
  id: z.string(),
  type: z.literal('spacer'),
  height: z.string().optional(),
});

// ===========================================
// COMBINED BLOCK SCHEMA (any block type)
// ===========================================

const BlockSchema: z.ZodType = z.union([
  HeaderBlockSchema,
  BioBlockSchema,
  TagsBlockSchema,
  CardBlockSchema,
  LinksBlockSchema,
  SocialBlockSchema,
  GridBlockSchema,
  TextBlockSchema,
  SectionBlockSchema,
  DividerBlockSchema,
  SpacerBlockSchema,
]);

// ===========================================
// PAGE SCHEMA
// ===========================================

const PageSchema = z.object({
  title: z.string(),
  theme: z.enum(['light', 'dark']).optional(),
  background: z.string().optional(),
});

// ===========================================
// COMPLETE UI DOCUMENT SCHEMA
// ===========================================

export const UIDocumentSchema = z.object({
  page: PageSchema,
  blocks: z.array(BlockSchema),
});

// ===========================================
// TYPESCRIPT TYPES (auto-generated from Zod)
// ===========================================

export type UIDocument = z.infer<typeof UIDocumentSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type Page = z.infer<typeof PageSchema>;

// Individual block types
export type HeaderBlock = z.infer<typeof HeaderBlockSchema>;
export type BioBlock = z.infer<typeof BioBlockSchema>;
export type TagsBlock = z.infer<typeof TagsBlockSchema>;
export type CardBlock = z.infer<typeof CardBlockSchema>;
export type LinksBlock = z.infer<typeof LinksBlockSchema>;
export type SocialBlock = z.infer<typeof SocialBlockSchema>;
export type GridBlock = z.infer<typeof GridBlockSchema>;
export type TextBlock = z.infer<typeof TextBlockSchema>;
export type SectionBlock = z.infer<typeof SectionBlockSchema>;
export type DividerBlock = z.infer<typeof DividerBlockSchema>;
export type SpacerBlock = z.infer<typeof SpacerBlockSchema>;
