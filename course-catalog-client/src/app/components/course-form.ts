import { Component, ElementRef, HostListener, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { Course, CourseInput } from '../models/course';
import { CourseService, describeError, fieldErrors } from '../services/course.service';
import { Icon } from '../shared/icon';
import { CourseCover } from '../shared/course-cover';
import { courseCode, courseMeta } from '../shared/course-meta';

export const TITLE_MIN = 3;
export const TITLE_MAX = 100;

/** Title must not be blank, and its trimmed length must be within bounds. */
export const titleValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '').trim();
  if (!value) return { blank: true };
  if (value.length < TITLE_MIN) return { tooShort: true };
  if (value.length > TITLE_MAX) return { tooLong: true };
  return null;
};

export interface SavedEvent {
  course: Course;
  mode: 'created' | 'updated';
}

@Component({
  selector: 'app-course-form',
  imports: [ReactiveFormsModule, Icon, CourseCover],
  template: `
    @if (open()) {
      <div class="overlay" (click)="close()"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header class="drawer-head">
          <div>
            <p class="eyebrow">{{ isEdit() ? codeLabel() : 'New course' }}</p>
            <h2 id="drawer-title">{{ isEdit() ? 'Edit course' : 'Create a course' }}</h2>
          </div>
          <button type="button" class="icon-btn" (click)="close()" aria-label="Close"><app-icon name="x" /></button>
        </header>

        <form class="drawer-body" [formGroup]="form" (ngSubmit)="submit()" novalidate id="course-form">
          <div class="preview">
            <app-course-cover [title]="titleValue() || 'Untitled course'" />
            <div class="preview-meta">
              <span class="tag">{{ topic() }}</span>
              <span class="preview-title">{{ titleValue().trim() || 'Untitled course' }}</span>
            </div>
          </div>

          @if (serverError()) {
            <div class="alert alert-error" role="alert">
              <app-icon name="alert-circle" />
              <div><strong>Couldn't save the course.</strong><br />{{ serverError() }}</div>
            </div>
          }

          <div class="field" [class.invalid]="showTitleError()">
            <div class="field-label">
              <label for="title">Title <span class="req">*</span></label>
              <span class="counter" [class.over]="titleLength() > max">{{ titleLength() }}/{{ max }}</span>
            </div>
            <input #titleInput id="title" type="text" formControlName="title" autocomplete="off"
                   placeholder="e.g. Angular Fundamentals" [attr.aria-invalid]="showTitleError()"
                   aria-describedby="title-help" />
            <p id="title-help" class="help">
              @if (showTitleError()) {
                <app-icon name="alert-circle" [size]="14" /> {{ titleErrorText() }}
              } @else {
                Between {{ min }} and {{ max }} characters. This is what learners see first.
              }
            </p>
          </div>

          <div class="field">
            <div class="field-label">
              <label for="description">Description <span class="optional">Optional</span></label>
              <span class="counter">{{ descriptionLength() }} chars</span>
            </div>
            <textarea id="description" rows="6" formControlName="description"
                      placeholder="What will learners be able to do after this course?"></textarea>
            <p class="help">A short summary shown on the course card.</p>
          </div>
        </form>

        <footer class="drawer-foot">
          <button type="button" class="btn btn-secondary" (click)="close()" [disabled]="saving()">Cancel</button>
          <button type="submit" form="course-form" class="btn btn-primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner"></span> Saving… }
            @else { <app-icon name="check" [size]="16" /> {{ isEdit() ? 'Save changes' : 'Create course' }} }
          </button>
        </footer>
      </aside>
    }
  `,
})
export class CourseForm {
  readonly open = input(false);
  /** The course being edited, or null to create a new one. */
  readonly course = input<Course | null>(null);
  readonly closed = output<void>();
  readonly saved = output<SavedEvent>();
  readonly notFound = output<Course>();

  private readonly service = inject(CourseService);
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');

  protected readonly min = TITLE_MIN;
  protected readonly max = TITLE_MAX;

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [titleValidator] }),
    description: new FormControl('', { nonNullable: true }),
  });

  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected readonly titleValue = toSignal(this.form.controls.title.valueChanges, { initialValue: '' });
  private readonly descriptionValue = toSignal(this.form.controls.description.valueChanges, { initialValue: '' });
  private readonly titleStatus = toSignal(
    this.form.controls.title.statusChanges.pipe(map(() => this.form.controls.title.errors)),
    { initialValue: null },
  );
  private readonly titleTouched = signal(false);

  protected readonly isEdit = computed(() => this.course() !== null);
  protected readonly codeLabel = computed(() => (this.course() ? courseCode(this.course()!.id) : ''));
  protected readonly topic = computed(() => courseMeta(this.titleValue()).topic);
  protected readonly titleLength = computed(() => this.titleValue().trim().length);
  protected readonly descriptionLength = computed(() => this.descriptionValue().length);

  protected readonly showTitleError = computed(
    () => !!this.titleStatus() && (this.titleTouched() || this.submitted()),
  );

  protected readonly titleErrorText = computed(() => {
    const e = this.titleStatus();
    if (!e) return '';
    if (e['server']) return e['server'];
    if (e['blank']) return "Title can't be blank.";
    if (e['tooShort']) return `Title must be at least ${TITLE_MIN} characters.`;
    if (e['tooLong']) return `Title can't be longer than ${TITLE_MAX} characters.`;
    return 'Title is invalid.';
  });

  constructor() {
    // Reset the form every time the drawer opens.
    effect(() => {
      if (!this.open()) return;
      const c = this.course();
      this.form.reset({ title: c?.title ?? '', description: c?.description ?? '' });
      this.serverError.set(null);
      this.submitted.set(false);
      this.titleTouched.set(false);
      setTimeout(() => this.titleInput()?.nativeElement.focus(), 50);
    });

    this.form.controls.title.valueChanges.subscribe(() => {
      if (this.form.controls.title.dirty) this.titleTouched.set(true);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.close();
  }

  close(): void {
    if (!this.saving()) this.closed.emit();
  }

  submit(): void {
    this.submitted.set(true);
    this.serverError.set(null);
    if (this.form.invalid) {
      this.titleInput()?.nativeElement.focus();
      return;
    }

    const raw = this.form.getRawValue();
    const input: CourseInput = {
      title: raw.title.trim(),
      description: raw.description.trim() || null,
    };

    const existing = this.course();
    const request = existing
      ? this.service.update(existing.id, input).pipe(map(() => ({ ...existing, ...input })))
      : this.service.create(input);

    this.saving.set(true);
    request.subscribe({
      next: (course) => {
        this.saving.set(false);
        this.saved.emit({ course, mode: existing ? 'updated' : 'created' });
      },
      error: (err) => {
        this.saving.set(false);
        if (existing && err?.status === 404) {
          this.notFound.emit(existing);
          return;
        }
        // Map server-side validation messages onto the form fields.
        const errors = fieldErrors(err);
        const titleMsg = (errors['Title'] ?? errors['title'])?.[0];
        if (titleMsg) {
          this.form.controls.title.setErrors({ server: titleMsg });
        }
        this.serverError.set(titleMsg ?? describeError(err));
      },
    });
  }
}
