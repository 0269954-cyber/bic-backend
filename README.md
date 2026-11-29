## 1. Descripción del proyecto

Este repositorio contiene el backend del sistema web **Empresa BIC**, desarrollado para administrar empleados, pedidos y etiquetas de producción.

El backend se encarga de recibir las solicitudes del frontend, consultar y actualizar la información en la base de datos, validar a los usuarios y generar archivos PDF y Excel.

El sistema está desplegado en una máquina virtual de AWS EC2 y utiliza MongoDB Atlas como base de datos.

**Enlace del proyecto:**  
https://anasofi.jorgeup.fun

## 2. Tecnologías utilizadas

- **Node.js:** ejecución del servidor.
- **Express.js:** creación de rutas y manejo de solicitudes HTTP.
- **MongoDB Atlas:** almacenamiento de la información.
- **Mongoose:** conexión y manejo de los modelos de MongoDB.
- **JWT:** autenticación de usuarios mediante tokens.
- **bcrypt:** almacenamiento seguro de contraseñas mediante hash.
- **Multer:** recepción de archivos Excel y CSV.
- **Docker:** ejecución del backend mediante contenedores.
- **AWS EC2:** alojamiento del proyecto en internet.

## 3. Estructura del proyecto

El backend está organizado en las siguientes carpetas y archivos:

```text
bic-backend/
├── config/
├── models/
├── routes/
├── middleware/
├── utils/
├── server.js
├── package.json
├── .env.example
└── README.md
```

**Descripción:**

- `config/`: configuración de la conexión a la base de datos.
- `models/`: modelos de empleados, pedidos, productos y etiquetas.
- `routes/`: rutas que utiliza el frontend para comunicarse con el backend.
- `middleware/`: verificación de tokens y permisos de usuarios.
- `utils/`: funciones auxiliares para importar archivos, realizar cálculos y generar PDF y Excel.
- `server.js`: archivo principal que inicia el servidor.
- `package.json`: dependencias y comandos del proyecto.

## 4. Funcionalidades principales

### Autenticación

El sistema permite iniciar sesión mediante número de empleado y contraseña.

Existen dos roles:

- **Administrador:** administra empleados y pedidos, y puede consultar etiquetas y exportar información.
- **Operador:** genera etiquetas, consulta sus registros y realiza reimpresiones.

Las rutas protegidas utilizan tokens JWT para verificar al usuario.

### Gestión de empleados

El administrador puede agregar, consultar, editar y eliminar empleados.

Cada empleado tiene un número, nombre, apellido, turno y rol.

Las contraseñas se guardan mediante hash con bcrypt.

### Gestión de pedidos

El administrador puede consultar pedidos e importar información desde archivos Excel o CSV.

El sistema calcula el avance de cada pedido utilizando las piezas registradas en las etiquetas.

También permite eliminar pedidos que todavía no han iniciado.

### Gestión de etiquetas

El operador puede seleccionar un cliente, pedido y producto para generar una etiqueta de producción.

El sistema permite:

- Consultar una vista previa antes de generar la etiqueta.
- Asignar el número de caja correspondiente.
- Calcular la cantidad de piezas.
- Generar etiquetas en PDF.
- Consultar y reimprimir etiquetas.
- Editar etiquetas y actualizar la información del pedido.
- Realizar eliminación lógica de etiquetas.
- Actualizar el porcentaje de avance de los pedidos.

El sistema verifica