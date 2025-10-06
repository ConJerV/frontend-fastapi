// src/app/components/login/login-callback/login-callback.spec.ts
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { LoginCallbackComponent } from './login-callback';

describe('LoginCallbackComponent', () => {
  let component: LoginCallbackComponent;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: router }],
    });

    component = new LoginCallbackComponent(TestBed.inject(Router));
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should navigate to /dashboard on init', () => {
    component.ngOnInit();
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });
});
