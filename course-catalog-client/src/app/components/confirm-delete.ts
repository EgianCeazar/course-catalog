import { Component, ElementRef, HostListener, effect, input, output, viewChild } from '@angular/core';
import { Course } from '../models/course';
import { Icon } from '../shared/icon';
import { courseCode } from '../shared/course-meta';

@Component({
  selector: 'app-confirm-delete',
  imports: [Icon],
  template: `
    @if (course(); as c) {
      <div class="overlay center" (click)="cancel()">
        <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="del-title"
             aria-describedby="del-desc" (click)="$event.stopPropagation()">
          <div class="modal-icon danger"><app-icon name="alert-triangle" [size]="22" /></div>
          <h2 id="del-title">Delete this course?</h2>
          <p id="del-desc">
            <strong>“{{ c.title }}”</strong> ({{ code(c.id) }}) will be permanently removed from the
            catalog. This can't be undone.
          </p>
          <div class="modal-actions">
            <button #cancelBtn type="button" class="btn btn-secondary" (click)="cancel()" [disabled]="busy()">Cancel</button>
            <button type="button" class="btn btn-danger" (click)="confirmed.emit(c)" [disabled]="busy()">
              @if (busy()) { <span class="spinner"></span> Deleting… }
              @else { <app-icon name="trash" [size]="16" /> Delete course }
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDelete {
  readonly course = input<Course | null>(null);
  readonly busy = input(false);
  readonly confirmed = output<Course>();
  readonly cancelled = output<void>();

  private readonly cancelBtn = viewChild<ElementRef<HTMLButtonElement>>('cancelBtn');
  protected readonly code = courseCode;

  constructor() {
    // Focus the safe option first, as destructive-action guidelines recommend.
    effect(() => {
      if (this.course()) setTimeout(() => this.cancelBtn()?.nativeElement.focus(), 30);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.course()) this.cancel();
  }

  cancel(): void {
    if (!this.busy()) this.cancelled.emit();
  }
}
