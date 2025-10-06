import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-login-callback',
  templateUrl: './login-callback.html',
  styleUrls: ['./login-callback.css'],
  imports: [CommonModule]
})
export class LoginCallbackComponent implements OnInit {
  constructor(private router: Router) {}

  ngOnInit(): void {
    // Aquí puedes hacer redirecciones o manejo del token si es necesario
    this.router.navigate(['/dashboard']);
  }
}
