import { Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { Course } from './models/course';
import { CourseService, describeError } from './services/course.service';
import { ToastService } from './services/toast.service';
import { CourseForm, SavedEvent } from './components/course-form';
import { ConfirmDelete } from './components/confirm-delete';
import { Toasts } from './components/toasts';
import { Icon } from './shared/icon';
import { CourseCover } from './shared/course-cover';
import { courseCode, courseMeta } from './shared/course-meta';

type SortKey = 'newest' | 'oldest' | 'az' | 'za';
type Filter = 'all' | 'described' | 'missing';
type View = 'grid' | 'table';

@Component({
  selector: 'app-root',
  imports: [CourseForm, ConfirmDelete, Toasts, Icon, CourseCover],
  templateUrl: './app.html',
})
export class App {
  private readonly service = inject(CourseService);
  private readonly toast = inject(ToastService);
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');

  // Data
  protected readonly courses = signal<Course[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly apiOnline = signal<boolean | null>(null);

  // UI state
  protected readonly query = signal('');
  protected readonly sort = signal<SortKey>('newest');
  protected readonly filter = signal<Filter>('all');
  protected readonly view = signal<View>((localStorage.getItem('catalog.view') as View) ?? 'grid');
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Course | null>(null);
  protected readonly deleting = signal<Course | null>(null);
  protected readonly deleteBusy = signal(false);
  protected readonly highlightId = signal<number | null>(null);

  protected readonly skeletons = Array.from({ length: 6 });
  protected readonly meta = courseMeta;
  protected readonly code = courseCode;

  protected readonly stats = computed(() => {
    const list = this.courses();
    const described = list.filter((c) => !!c.description?.trim()).length;
    const topics = new Set(list.map((c) => courseMeta(c.title).topic)).size;
    return { total: list.length, described, missing: list.length - described, topics };
  });

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const f = this.filter();
    const list = this.courses().filter((c) => {
      const hasDesc = !!c.description?.trim();
      if (f === 'described' && !hasDesc) return false;
      if (f === 'missing' && hasDesc) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q) ||
        courseCode(c.id).toLowerCase().includes(q) ||
        courseMeta(c.title).topic.toLowerCase().includes(q)
      );
    });
    const sorted = [...list];
    switch (this.sort()) {
      case 'newest': sorted.sort((a, b) => b.id - a.id); break;
      case 'oldest': sorted.sort((a, b) => a.id - b.id); break;
      case 'az': sorted.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'za': sorted.sort((a, b) => b.title.localeCompare(a.title)); break;
    }
    return sorted;
  });

  protected readonly isFiltered = computed(() => this.query().trim() !== '' || this.filter() !== 'all');

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.service.getAll().subscribe({
      next: (list) => {
        this.courses.set(list);
        this.loading.set(false);
        this.apiOnline.set(true);
      },
      error: (err) => {
        this.loadError.set(describeError(err));
        this.loading.set(false);
        this.apiOnline.set(false);
      },
    });
  }

  // ----- toolbar -----
  setQuery(e: Event) { this.query.set((e.target as HTMLInputElement).value); }
  setSort(e: Event) { this.sort.set((e.target as HTMLSelectElement).value as SortKey); }
  setView(v: View) { this.view.set(v); localStorage.setItem('catalog.view', v); }
  clearFilters() { this.query.set(''); this.filter.set('all'); }

  // ----- create / edit -----
  openCreate(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  openEdit(course: Course): void {
    this.editing.set(course);
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
  }

  onSaved({ course, mode }: SavedEvent): void {
    if (mode === 'created') {
      this.courses.update((list) => [...list, course]);
      this.toast.success('Course created', `“${course.title}” was added to the catalog.`);
    } else {
      this.courses.update((list) => list.map((c) => (c.id === course.id ? course : c)));
      this.toast.success('Changes saved', `“${course.title}” was updated.`);
    }
    this.apiOnline.set(true);
    this.flash(course.id);
    this.formOpen.set(false);
  }

  onEditNotFound(course: Course): void {
    this.formOpen.set(false);
    this.courses.update((list) => list.filter((c) => c.id !== course.id));
    this.toast.error('Course not found', `“${course.title}” was deleted elsewhere, so the list has been refreshed.`);
  }

  // ----- delete -----
  askDelete(course: Course): void {
    this.deleting.set(course);
  }

  confirmDelete(course: Course): void {
    this.deleteBusy.set(true);
    this.service.delete(course.id).subscribe({
      next: () => {
        this.courses.update((list) => list.filter((c) => c.id !== course.id));
        this.toast.success('Course deleted', `“${course.title}” was removed.`);
        this.finishDelete();
      },
      error: (err) => {
        if (err?.status === 404) {
          this.courses.update((list) => list.filter((c) => c.id !== course.id));
          this.toast.info('Already removed', `“${course.title}” had already been deleted.`);
        } else {
          this.toast.error("Couldn't delete the course", describeError(err));
          if (err?.status === 0) this.apiOnline.set(false);
        }
        this.finishDelete();
      },
    });
  }

  private finishDelete(): void {
    this.deleteBusy.set(false);
    this.deleting.set(null);
  }

  private flash(id: number): void {
    this.highlightId.set(id);
    setTimeout(() => this.highlightId.set(null), 1800);
  }

  // ----- keyboard shortcuts: "/" search, "n" new course -----
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
    if (typing || this.formOpen() || this.deleting() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') {
      e.preventDefault();
      this.searchBox()?.nativeElement.focus();
    } else if (e.key.toLowerCase() === 'n') {
      e.preventDefault();
      this.openCreate();
    }
  }
}
