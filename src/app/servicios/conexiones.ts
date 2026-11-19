import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

type Origen = 'internas' | 'externas';

@Injectable({
    providedIn: 'root'
})
export class DatabaseService {
    private baseUrl = 'http://localhost:8080/';

    constructor(private http: HttpClient) { }

    private manejarError(mensaje: string) {
        return catchError((error) => {
            console.error(mensaje, error);
            return throwError(() => new Error(mensaje));
        });
    }

    // ---------- INSTANCIAS ----------
    getInstancias(origen: Origen): Observable<any> {
        return this.http
            .get(`${this.baseUrl}instancias_${origen}`)
            .pipe(this.manejarError('Error al obtener las instancias'));
    }

    agregarInstancia(origen: Origen, instancia: any): Observable<any> {
        return this.http
            .post(`${this.baseUrl}instancias_${origen}`, instancia)
            .pipe(this.manejarError('Error al agregar la instancia'));
    }

    actualizarInstancia(origen: Origen, id: string, cambios: any): Observable<any> {
        return this.http
            .patch(`${this.baseUrl}instancias_${origen}/${id}`, cambios)
            .pipe(this.manejarError('Error al actualizar la instancia'));
    }

    eliminarInstancia(origen: Origen, id: string): Observable<any> {
        return this.http
            .delete(`${this.baseUrl}instancias_${origen}/${id}`)
            .pipe(this.manejarError('Error al eliminar la instancia'));
    }

    // ---------- PROGRAMAS ----------
    getProgramas(origen: Origen): Observable<any> {
        return this.http
            .get(`${this.baseUrl}programas_${origen}`)
            .pipe(this.manejarError('Error al obtener los programas'));
    }

    agregarPrograma(origen: Origen, programa: any): Observable<any> {
        return this.http
            .post(`${this.baseUrl}programas_${origen}`, programa)
            .pipe(this.manejarError('Error al agregar el programa'));
    }

    actualizarPrograma(origen: Origen, id: string, cambios: any): Observable<any> {
        return this.http
            .patch(`${this.baseUrl}programas_${origen}/${id}`, cambios)
            .pipe(this.manejarError('Error al actualizar el programa'));
    }

    eliminarPrograma(origen: Origen, id: string): Observable<any> {
        return this.http
            .delete(`${this.baseUrl}programas_${origen}/${id}`)
            .pipe(this.manejarError('Error al eliminar el programa'));
    }
}