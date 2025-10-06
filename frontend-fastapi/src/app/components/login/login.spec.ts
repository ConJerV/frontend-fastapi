// src/app/components/login/login.spec.ts
import { TestBed } from '@angular/core/testing';
import { LoginComponent } from './login'; // <-- tu componente standalone
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth';

describe('Login Component', () => {
  let component: LoginComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // Al ser standalone lo importamos aquí y Angular resuelve sus dependencias
      imports: [LoginComponent],
      providers: [
        { provide: Router, useValue: { navigateByUrl: jasmine.createSpy('navigateByUrl') } },
        { provide: Auth, useValue: { login: () => of({ access_token: 'dummy' }) } }
      ]
    });

    const fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create login component', () => {
    expect(component).toBeTruthy();
  });
});

