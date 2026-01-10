export enum Language {
  SPANISH = 'Spanish',
  FRENCH = 'French',
  GERMAN = 'German',
  JAPANESE = 'Japanese',
  MANDARIN = 'Mandarin Chinese',
  ENGLISH = 'English',
  ITALIAN = 'Italian',
  KOREAN = 'Korean'
}

export enum Proficiency {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced'
}

export enum Topic {
  CASUAL = 'Casual Conversation',
  TRAVEL = 'Travel & Directions',
  BUSINESS = 'Business & Career',
  FOOD = 'Food & Dining',
  HOBBIES = 'Hobbies & Interests'
}

export interface SessionConfig {
  language: Language;
  proficiency: Proficiency;
  topic: Topic;
}

export interface TranscriptItem {
  id: string;
  sender: 'user' | 'model';
  text: string;
  isComplete: boolean;
}