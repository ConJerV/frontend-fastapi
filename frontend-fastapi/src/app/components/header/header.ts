import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css']
})
export class HeaderComponent {
  @Output() toggleSidebar = new EventEmitter<void>();

  constructor(private router: Router) {}

  onToggle() {
    this.toggleSidebar.emit();
  }

  logout() {
    // Borra cualquier rastro de sesión
    localStorage.removeItem('token');
    localStorage.removeItem('remember');
    sessionStorage.removeItem('token');

    // (Opcional) limpia otros estados de UI si los guardas en storage

    // Redirige al login y reemplaza la URL para que “Atrás” no vuelva a la app
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
