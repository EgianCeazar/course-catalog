export interface Course {
  id: number;
  title: string;
  description: string | null;
}

/** Payload for POST / PUT. The server assigns the id. */
export interface CourseInput {
  title: string;
  description: string | null;
}
