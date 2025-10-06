import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HeaderComponent } from '../header/header';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, HeaderComponent],
  templateUrl: './layout.html',
  styleUrls: ['./layout.css']
})
export class LayoutComponent {
  sidebarOpen = true;
  isMobile = false;

  // 👇 estado de los submenús (puedes agregar más grupos si quieres)
  grp = {
    proyectos: true,   // abierto al cargar
    generales: false   // cerrado al cargar
  };

  // opcional: helper para togglear por nombre
  toggleGroup(key: keyof typeof this.grp) {
    this.grp[key] = !this.grp[key];
  }

  toggleSidebar() { this.sidebarOpen = !this.sidebarOpen; }
  closeSidebarIfMobile() { if (this.isMobile) this.sidebarOpen = false; }
}
