import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, shareReplay, tap } from 'rxjs/operators';

type Origen = 'internas' | 'externas';

@Injectable({
    providedIn: 'root'
})
export class DatabaseService {
    private baseUrl = 'https://api.mireparto.online/';
    private cacheInstancias = new Map<Origen, Observable<any[]>>();
    private cacheProgramas = new Map<Origen, Observable<any[]>>();

    constructor(private http: HttpClient) { }

    private manejarError<T>(mensaje: string) {
        return catchError<T, Observable<never>>((error) => {
            console.error(mensaje, error);
            return throwError(() => error);
        });
    }

    // ---------- INSTANCIAS ----------
    getInstancias(origen: Origen, forzar = false): Observable<any[]> {
        if (forzar) this.cacheInstancias.delete(origen);
        if (!this.cacheInstancias.has(origen)) {
            const peticion = this.http
                .get<any[]>(`${this.baseUrl}instancias_${origen}`)
                .pipe(
                    this.manejarError<any[]>('Error al obtener las instancias'),
                    tap({ error: () => this.cacheInstancias.delete(origen) }),
                    shareReplay(1)
                );
            this.cacheInstancias.set(origen, peticion);
        }
        return this.cacheInstancias.get(origen)!;
    }

    agregarInstancia(origen: Origen, instancia: any): Observable<any> {
        return this.http
            .post(`${this.baseUrl}instancias_${origen}`, instancia)
            .pipe(
                tap(() => this.cacheInstancias.delete(origen)),
                this.manejarError('Error al agregar la instancia')
            );
    }

    actualizarInstancia(origen: Origen, id: string, cambios: any): Observable<any> {
        return this.http
            .patch(`${this.baseUrl}instancias_${origen}/${id}`, cambios)
            .pipe(
                tap(() => this.cacheInstancias.delete(origen)),
                this.manejarError('Error al actualizar la instancia')
            );
    }

    eliminarInstancia(origen: Origen, id: string): Observable<any> {
        return this.http
            .delete(`${this.baseUrl}instancias_${origen}/${id}`)
            .pipe(
                tap(() => this.cacheInstancias.delete(origen)),
                this.manejarError('Error al eliminar la instancia')
            );
    }

    // ---------- PROGRAMAS ----------
    getProgramas(origen: Origen, forzar = false): Observable<any[]> {
        if (forzar) this.cacheProgramas.delete(origen);
        if (!this.cacheProgramas.has(origen)) {
            const peticion = this.http
                .get<any[]>(`${this.baseUrl}programas_${origen}`)
                .pipe(
                    this.manejarError<any[]>('Error al obtener los programas'),
                    tap({ error: () => this.cacheProgramas.delete(origen) }),
                    shareReplay(1)
                );
            this.cacheProgramas.set(origen, peticion);
        }
        return this.cacheProgramas.get(origen)!;
    }

    agregarPrograma(origen: Origen, programa: any): Observable<any> {
        return this.http
            .post(`${this.baseUrl}programas_${origen}`, programa)
            .pipe(
                tap(() => this.cacheProgramas.delete(origen)),
                this.manejarError('Error al agregar el programa')
            );
    }

    actualizarPrograma(origen: Origen, id: string, cambios: any): Observable<any> {
        return this.http
            .patch(`${this.baseUrl}programas_${origen}/${id}`, cambios)
            .pipe(
                tap(() => this.cacheProgramas.delete(origen)),
                this.manejarError('Error al actualizar el programa')
            );
    }

    eliminarPrograma(origen: Origen, id: string): Observable<any> {
        return this.http
            .delete(`${this.baseUrl}programas_${origen}/${id}`)
            .pipe(
                tap(() => this.cacheProgramas.delete(origen)),
                this.manejarError('Error al eliminar el programa')
            );
    }
    // ---------- PDF ----------
    subirPdf(origen: Origen, id: string, archivo: File, rotacion = 0): Observable<any> {
        const datos = new FormData();
        datos.append('archivo', archivo);
        datos.append('rotacion', String(rotacion));
        return this.http
            .post(`${this.baseUrl}programas_${origen}/${id}/pdf`, datos)
            .pipe(
                tap(() => this.cacheProgramas.delete(origen)),
                this.manejarError('Error al subir el PDF')
            );
    }

    descargarPdf(origen: Origen, id: string): Observable<Blob> {
        return this.http.get(`${this.baseUrl}programas_${origen}/${id}/pdf`, { responseType: 'blob' });
    }
    verificarCodigo(codigo: string): Observable<any> {
        return this.http.get(`${this.baseUrl}verificar/${encodeURIComponent(codigo)}`);
    }
}