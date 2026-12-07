# Solicitud de vacaciones — versión en la nube con APIs

Práctica de Programación en ambiente cliente servidor (Parte III, versión extendida).

## Qué cambió respecto a la Parte III

| Antes | Ahora |
|---|---|
| n8n en mi computadora (localhost) | n8n publicado en Render |
| Nodo **Postgres** "Obtener días libres" (SELECT) | Nodo **HTTP Request** `GET /empleados/:email` a `vacaciones-api` |
| Nodo **Postgres** "Actualizar días libres" (UPDATE) | Nodo **HTTP Request** `PATCH /empleados/:email/descontar` |
| Cualquiera con el link podía aprobar | El formulario de RH pide **usuario y contraseña** (solo el profesor, como Recursos Humanos) |

## Flujo

```
Formulario de solicitud → Obtener días libres (API) → Calcular días solicitados → ¿Tiene suficientes vacaciones?
   ├─ No → Añadir error → Enviar correo - Error
   └─ Sí → Avisar a RH en Discord (link) → Esperar a Recursos Humanos 48 horas (formulario con contraseña)
              → ¿RH aprobó?
                 ├─ Rechazar / sin respuesta → Añadir error - Rechazada por RH → Enviar correo - Rechazo (con motivo)
                 └─ Aprobar → Crear evento de vacaciones de empleado (Google Calendar)
                              → Actualizar días libres (API) → Enviar correo - Aprobada
```

## API `vacaciones-api`

| Método | Ruta | Cuerpo | Para qué |
|---|---|---|---|
| GET | `/empleados` | — | Ver todos |
| GET | `/empleados/:email` | — | Días disponibles de un empleado |
| POST | `/empleados` | `{"nombre","email","dias_vacaciones"}` | Dar de alta |
| PUT | `/empleados/:email` | `{"nombre"?, "dias_vacaciones"?}` | Editar |
| PATCH | `/empleados/:email/descontar` | `{"dias": 7}` | Restar días aprobados |
| DELETE | `/empleados/:email` | — | Borrar |

## Publicación
1. Render → **New → Blueprint** → este repositorio → **Apply** (crea `vacaciones-api`, `vacaciones-n8n` y `n8n-db`).
2. Abrir n8n, crear la cuenta de dueño e importar `Solicitud_de_vacaciones_API.json`.
3. Conectar Gmail, Google Calendar (agregar en Google Cloud la URI `https://vacaciones-n8n.onrender.com/rest/oauth2-credential/callback`) y el webhook de Discord.
4. En **Esperar a Recursos Humanos 48 horas** → Authentication: **Basic Auth** → credencial **Acceso Recursos Humanos** (usuario y contraseña que se le dan al profesor).
5. Activar el flujo y compartir la URL de producción del formulario.

## Avisos del plan gratis de Render
- Los servicios se duermen tras 15 min sin uso; la primera visita tarda ~1 minuto.
- La API guarda los empleados en un archivo; al reiniciarse vuelve a `api/seed.json`.
- La base gratis `n8n-db` dura 30 días.
