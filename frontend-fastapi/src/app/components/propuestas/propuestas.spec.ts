import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PropuestasComponent } from './propuestas';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';

describe('PropuestasComponent', () => {
  let component: PropuestasComponent;
  let fixture: ComponentFixture<PropuestasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        PropuestasComponent // Standalone component
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PropuestasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
