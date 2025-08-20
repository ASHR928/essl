import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Url } from './_setUrl/url';

@Injectable({
  providedIn: 'root'
})
export class ForceMenuReloadService {
  private menuCache = new BehaviorSubject<any[]>([]);
  private timestamp = new Date().getTime();

  constructor(private http: HttpClient) {}

  /**
   * Forces a reload of the menu JSON with cache busting
   */
  forceReloadMenu(): Observable<any> {
    // Add timestamp to prevent caching
    const url = `${Url.menuJson}?_t=${this.timestamp}`;
    
    console.log('Force reloading menu from:', url);
    
    return this.http.get<any[]>(url).pipe(
      tap(menuItems => {
        console.log('Loaded menu items:', menuItems);
        this.menuCache.next(menuItems);
      })
    );
  }

  /**
   * Gets the cached menu or loads it if not available
   */
  getMenu(): Observable<any[]> {
    if (this.menuCache.value.length === 0) {
      this.forceReloadMenu().subscribe();
    }
    return this.menuCache.asObservable();
  }

  /**
   * Gets menu items filtered by user type
   */
  getMenuForUserType(userType: string): Observable<any[]> {
    return new Observable(observer => {
      this.getMenu().subscribe(menuItems => {
        console.log('Filtering menu for user type:', userType);
        const filteredItems = menuItems.filter(item => String(item.loginType) === String(userType));
        console.log('Filtered items:', filteredItems);
        observer.next(filteredItems);
        observer.complete();
      });
    });
  }
}
