import { Component, computed, input } from '@angular/core';
import { Icon } from './icon';
import { courseMeta } from './course-meta';

@Component({
  selector: 'app-course-cover',
  imports: [Icon],
  template: `
    <div class="cover" [class.compact]="compact()" [style.background]="meta().gradient">
      <span class="cover-pattern"></span>
      @if (compact()) {
        <span class="cover-initials">{{ meta().initials }}</span>
      } @else {
        <span class="cover-icon"><app-icon [name]="meta().icon" [size]="22" /></span>
        <span class="cover-initials">{{ meta().initials }}</span>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .cover {
      position: relative; overflow: hidden; aspect-ratio: 16 / 9; width: 100%;
      display: flex; align-items: flex-end; justify-content: space-between;
      padding: 14px 16px; color: #fff; isolation: isolate;
    }
    .cover-pattern {
      position: absolute; inset: 0; z-index: -1; opacity: .22;
      background-image:
        radial-gradient(circle at 85% 15%, rgba(255,255,255,.9) 0 18%, transparent 19%),
        radial-gradient(circle at 85% 15%, transparent 0 30%, rgba(255,255,255,.5) 31% 32%, transparent 33%),
        radial-gradient(circle at 85% 15%, transparent 0 44%, rgba(255,255,255,.35) 45% 46%, transparent 47%),
        linear-gradient(transparent 0 0);
    }
    .cover-icon {
      width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center;
      background: rgba(255,255,255,.18); backdrop-filter: blur(4px);
      border: 1px solid rgba(255,255,255,.28);
    }
    .cover-initials {
      font-weight: 800; font-size: 34px; letter-spacing: -.02em; line-height: 1;
      opacity: .92; text-shadow: 0 2px 12px rgba(0,0,0,.15);
    }
    .cover.compact {
      aspect-ratio: 1; width: 40px; padding: 0; border-radius: 10px;
      align-items: center; justify-content: center;
    }
    .cover.compact .cover-initials { font-size: 14px; }
  `,
})
export class CourseCover {
  readonly title = input.required<string>();
  readonly compact = input(false);
  protected readonly meta = computed(() => courseMeta(this.title()));
}
