import { Component, inject } from '@angular/core';
import { ToastService } from '../services/toast.service';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toastService.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast-' + t.kind" role="status">
          <span class="toast-icon">
            <app-icon [name]="t.kind === 'success' ? 'check-circle' : t.kind === 'error' ? 'alert-circle' : 'info'" />
          </span>
          <div class="toast-text">
            <strong>{{ t.title }}</strong>
            @if (t.message) { <span>{{ t.message }}</span> }
          </div>
          <button type="button" class="icon-btn sm" (click)="toastService.dismiss(t.id)" aria-label="Dismiss">
            <app-icon name="x" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toastService = inject(ToastService);
}
