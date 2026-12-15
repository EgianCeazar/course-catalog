import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Course, CourseInput } from '../models/course';

export const API_BASE_URL = 'http://localhost:5197';

@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/api/courses`;

  getAll(): Observable<Course[]> {
    return this.http.get<Course[]>(this.url);
  }

  getById(id: number): Observable<Course> {
    return this.http.get<Course>(`${this.url}/${id}`);
  }

  create(input: CourseInput): Observable<Course> {
    return this.http.post<Course>(this.url, input);
  }

  update(id: number, input: CourseInput): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, { id, ...input });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

/** Field-level validation errors from an ASP.NET Core ValidationProblemDetails response. */
export function fieldErrors(err: unknown): Record<string, string[]> {
  if (err instanceof HttpErrorResponse && err.status === 400 && err.error?.errors) {
    return err.error.errors as Record<string, string[]>;
  }
  return {};
}

/** Turns any HTTP failure into one sentence a person can act on. */
export function describeError(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'Something unexpected went wrong.';
  switch (err.status) {
    case 0:
      return "Can't reach the server. Check that the API is running on " + API_BASE_URL + '.';
    case 400:
      return err.error?.title ?? err.error?.message ?? 'Some fields are invalid.';
    case 404:
      return err.error?.message ?? 'That course no longer exists.';
    default:
      return `The server returned an error (${err.status}). Please try again.`;
  }
}
