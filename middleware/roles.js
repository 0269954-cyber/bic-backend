const soloAdministrador = (req, res, next) => {
    if (!req.usuario || req.usuario.rol !== 'Administrador') {
        return res.status(403).json({ mensaje: 'Acceso denegado' });
    }
    next();
};

const soloOperador = (req, res, next) => {
    if (!req.usuario || req.usuario.rol !== 'Operador') {
        return res.status(403).json({ mensaje: 'Acceso denegado' });
    }
    next();
};

export { soloOperador };
export default soloAdministrador;
