import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ApiService, TokenResponse } from '../../services/api';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatCheckboxModule, MatButtonModule, MatIconModule
  ],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class LoginComponent {
  hide = true;
  username = '';
  password = '';
  remember = false;
  loading = false;
  errorMsg = '';

  constructor(private api: ApiService, private router: Router) {}

  submit() {
    this.errorMsg = '';
    if (!this.username || !this.password) {
      this.errorMsg = 'Ingrese usuario y contraseña';
      return;
    }
    this.loading = true;

    this.api.login(this.username, this.password).subscribe({
      next: (tok: TokenResponse) => {
        // Guarda en un solo storage
        const storage = this.remember ? localStorage : sessionStorage;
        storage.setItem('token', tok.access_token);
        (storage === localStorage ? sessionStorage : localStorage).removeItem('token');

        this.router.navigate(['/proyectos']);
      },
      error: () => {
        this.errorMsg = 'Credenciales inválidas';
        this.loading = false;
      },
      complete: () => (this.loading = false),
    });
  }

  logout() {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    this.router.navigate(['/login']);
  }

  goRecover() {
    alert('Contacta al administrador para recuperar tu acceso.');
  }

  microsoftLogin() {
    window.location.href = 'http://186.64.122.150:8081/login-microsoft';
  }
}
