import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL, CourseService, describeError, fieldErrors } from './course.service';
import { titleValidator } from '../components/course-form';
import { FormControl } from '@angular/forms';

describe('CourseService', () => {
  let service: CourseService;
  let http: HttpTestingController;
  const url = `${API_BASE_URL}/api/courses`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CourseService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('READ: GET /api/courses returns the list', () => {
    let result: unknown;
    service.getAll().subscribe((r) => (result = r));
    const req = http.expectOne(url);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, title: 'Angular Basics', description: null }]);
    expect(result).toEqual([{ id: 1, title: 'Angular Basics', description: null }]);
  });

  it('CREATE: POST /api/courses sends the payload', () => {
    service.create({ title: 'SQL 101', description: 'Intro' }).subscribe();
    const req = http.expectOne(url);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ title: 'SQL 101', description: 'Intro' });
    req.flush({ id: 7, title: 'SQL 101', description: 'Intro' });
  });

  it('UPDATE: PUT /api/courses/:id sends id + fields', () => {
    service.update(7, { title: 'SQL 102', description: null }).subscribe();
    const req = http.expectOne(`${url}/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ id: 7, title: 'SQL 102', description: null });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('DELETE: DELETE /api/courses/:id', () => {
    service.delete(7).subscribe();
    const req = http.expectOne(`${url}/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('ERROR: a 404 is turned into a readable message', () => {
    let message = '';
    service.getById(999).subscribe({ error: (e) => (message = describeError(e)) });
    http.expectOne(`${url}/999`).flush({ message: 'Course 999 not found.' }, { status: 404, statusText: 'Not Found' });
    expect(message).toBe('Course 999 not found.');
  });

  it('ERROR: an unreachable server reports a connection problem', () => {
    let message = '';
    service.getAll().subscribe({ error: (e) => (message = describeError(e)) });
    http.expectOne(url).error(new ProgressEvent('error'), { status: 0 });
    expect(message).toContain("Can't reach the server");
  });

  it('ERROR: 400 validation errors are exposed per field', () => {
    let errors: Record<string, string[]> = {};
    service.create({ title: '', description: null }).subscribe({ error: (e) => (errors = fieldErrors(e)) });
    http.expectOne(url).flush(
      { title: 'One or more validation errors occurred.', errors: { Title: ['Title is required.'] } },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(errors['Title']).toEqual(['Title is required.']);
  });
});

describe('titleValidator', () => {
  const check = (v: string) => titleValidator(new FormControl(v));
  it('rejects blank and whitespace-only titles', () => {
    expect(check('')).toEqual({ blank: true });
    expect(check('    ')).toEqual({ blank: true });
  });
  it('rejects titles shorter than 3 characters', () => expect(check(' ab ')).toEqual({ tooShort: true }));
  it('rejects titles longer than 100 characters', () => expect(check('x'.repeat(101))).toEqual({ tooLong: true }));
  it('accepts a valid title', () => expect(check('Web Development')).toBeNull());
});
