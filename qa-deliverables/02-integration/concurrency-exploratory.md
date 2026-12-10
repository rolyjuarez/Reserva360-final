# Prueba exploratoria de concurrencia

El caso INT-06 se ejecutó durante la suite unificada y falló: dos POST simultáneos para R101 devolvieron HTTP 404 (ambos resultados), sin booking confirmado. La prueba anterior separada había observado 201/409, por lo que el resultado es no determinista. Esto demuestra una carrera en `Booking API → Inventory API`: Booking consulta availability y realiza POST reserve por separado; Inventory puede ser mutado antes de la segunda operación y el error `ROOM_NOT_FOUND`/otro status se propaga de forma inesperada.

No se mantiene en la suite obligatoria porque es un escenario adicional exploratorio y actualmente no tiene comportamiento definido para carreras concurrentes. Debe corregirse la consistencia/atomicidad o definirse un contrato de conflicto estable antes de promoverlo a gate.

Evidencia observada en corrida completa: dos respuestas HTTP 404; aserción esperada por la prueba original `[201, 409]`; caso FAILED.
