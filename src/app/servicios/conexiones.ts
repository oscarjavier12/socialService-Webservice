import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators'; // O directamente desde 'rxjs' en versiones recientes

@Injectable({
    providedIn: 'root' // Hace que el servicio esté disponible en toda la aplicación
})
export class DatabaseService {
    private baseUrl: string = 'http://localhost:8080/';

    
    constructor(private http: HttpClient) { }

    getIntanciasInternas(): Observable<any> {
        return this.http.get(this.baseUrl + 'instancias_internas').pipe(
            catchError((error) => {
                console.error('Error al obtener las instancias:', error);
                return throwError(() => new Error('Error al obtener las instancias'));
            })
        );
    }
    getProgramasInternas(): Observable<any> {
        return this.http.get(this.baseUrl + `programas_internas`).pipe(
            catchError((error) => {
                console.error('Error al obtener los programas:', error);
                return throwError(() => new Error('Error al obtener los programas'));
            })
        );
    }
    getIntanciasExternas(): Observable<any> {
        return this.http.get(this.baseUrl + 'instancias_externas').pipe(
            catchError((error) => {
                console.error('Error al obtener las instancias:', error);
                return throwError(() => new Error('Error al obtener las instancias'));
            })
        );
    }
    getProgramasExternas(): Observable<any> {
        return this.http.get(this.baseUrl + `programas_externas`).pipe(
            catchError((error) => {
                console.error('Error al obtener los programas:', error);
                return throwError(() => new Error('Error al obtener los programas'));
            })
        );
    }

}