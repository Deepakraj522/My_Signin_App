/**
 * UI Document Types for JSON-based UI generation
 * These types define the structure that AI generates and the renderer consumes
 */

// Base style type - inline CSS properties
export type CSSProperties = React.CSSProperties;

// Page configuration
export interface PageConfig {
  title: string;
  theme: 'dark' | 'light';
  background: string;
}

// Base block interface
export interface BaseBlock {
  id: string;
  type: string;
}

// Header block
export interface HeaderBlock extends BaseBlock {
  type: 'header';
  name: string;
  tagline?: string;
  containerStyle?: CSSProperties;
  nameStyle?: CSSProperties;
  taglineStyle?: CSSProperties;
}

// Bio/Text block
export interface BioBlock extends BaseBlock {
  type: 'bio';
  content: string;
  style?: CSSProperties;
}

// Text block
export interface TextBlock extends BaseBlock {
  type: 'text';
  content: string;
  style?: CSSProperties;
}

// Tags block
export interface TagsBlock extends BaseBlock {
  type: 'tags';
  items: string[];
  containerStyle?: CSSProperties;
  tagStyle?: CSSProperties;
}

// Card block
export interface CardBlock extends BaseBlock {
  type: 'card';
  title: string;
  content: string;
  containerStyle?: CSSProperties;
  titleStyle?: CSSProperties;
  contentStyle?: CSSProperties;
}

// Grid block (container)
export interface GridBlock extends BaseBlock {
  type: 'grid';
  columns: number;
  containerStyle?: CSSProperties;
  children: UIBlock[];
}

// Section block (container)
export interface SectionBlock extends BaseBlock {
  type: 'section';
  title?: string;
  containerStyle?: CSSProperties;
  titleStyle?: CSSProperties;
  children: UIBlock[];
}

// Link item
export interface LinkItem {
  text: string;
  url?: string;
  style?: CSSProperties;
}

// Links block
export interface LinksBlock extends BaseBlock {
  type: 'links';
  items: LinkItem[];
  containerStyle?: CSSProperties;
}

// Social platform link
export interface SocialLink {
  platform: string;
  url?: string;
  style?: CSSProperties;
}

// Social block
export interface SocialBlock extends BaseBlock {
  type: 'social';
  links: SocialLink[];
  containerStyle?: CSSProperties;
}

// Divider block
export interface DividerBlock extends BaseBlock {
  type: 'divider';
  style?: CSSProperties;
}

// Spacer block
export interface SpacerBlock extends BaseBlock {
  type: 'spacer';
  height: string;
}

// Image block (placeholder - no actual images)
export interface ImageBlock extends BaseBlock {
  type: 'image';
  alt: string;
  placeholder?: string;
  style?: CSSProperties;
}

// Union type of all blocks
export type UIBlock =
  | HeaderBlock
  | BioBlock
  | TextBlock
  | TagsBlock
  | CardBlock
  | GridBlock
  | SectionBlock
  | LinksBlock
  | SocialBlock
  | DividerBlock
  | SpacerBlock
  | ImageBlock;

// Complete UI Document
export interface UIDocument {
  page: PageConfig;
  blocks: UIBlock[];
}

// Chat message type
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// API response type
export interface ChatAPIResponse {
  success: boolean;
  ui?: UIDocument;
  error?: string;
  rawResponse?: string;
}
