import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {Catalogo} from './componentes/catalogo/catalogo';

@Component({
  imports: [RouterOutlet,Catalogo],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('servicesocial-WebSite');
}
