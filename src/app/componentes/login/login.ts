import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../servicios/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private esBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  cargando = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  ngOnInit(): void {
    // Si ya hay sesión válida en el navegador, no tiene sentido ver el login
    if (this.esBrowser && this.auth.estaLogueado()) {
      const destino = this.route.snapshot.queryParamMap.get('returnUrl') || '/programas';
      this.router.navigateByUrl(destino);
    }
  }

  entrar(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.cargando.set(true);

    const { correo, password } = this.form.getRawValue();
    this.auth.login(correo.trim(), password).subscribe({
      next: () => {
        const destino = this.route.snapshot.queryParamMap.get('returnUrl') || '/programas';
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(
          err?.status === 401 ? 'Usuario o contraseña incorrectos' : 'No se pudo conectar con el servidor'
        );
      },
    });
  }
}