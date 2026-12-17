# Energie.be

Precios horarios de electricidad dinámica en Bélgica, en Gladys.

La integración lee los precios spot belgas del día siguiente (API pública gratuita Energy-Charts, sin cuenta) y los convierte en **su** precio por kWh con la fórmula de su contrato dinámico. No es un servicio oficial de Energie.be: compruebe la fórmula con su contrato.

## Instalación

1. En Gladys, abra **Integraciones** y la tienda de integraciones externas.
2. Busque **Energie.be** y pulse **Instalar**.
3. Espere a que arranque el contenedor y abra la pestaña **Configuración**.

## Configuración

- **Coeficiente del precio spot**, **Suplemento fijo (c€/kWh)** e **IVA (%)**: precio = (spot × coeficiente + suplemento) × (1 + IVA).
- **Umbral barato (€/kWh)**: una hora a este precio o menos es «barata».
- **Intervalo de actualización**: mínimo un minuto. El botón **Probar el servicio de precios** comprueba la conexión.

Después abra la pestaña **Descubrimiento** y añada el dispositivo **Energie.be dynamic price**.

## Uso

El dispositivo expone el precio actual por kWh, un indicador de «hora barata» y los precios mínimo, máximo y medio de hoy. Los precios del día siguiente aparecen al publicarse (normalmente a primera hora de la tarde).

## Escenas y paneles

- Disparadores: **El precio pasa a ser barato** (una vez, cuando la hora pasa a ser barata) y **Nuevos precios publicados**.
- Acciones: **Actualizar los precios** y **Encontrar las horas más baratas** (la serie de N horas consecutivas más barata, con hora de inicio, retraso y precio medio como salida).
- Widget **Precio de la electricidad**: precio actual, hora barata o normal, rango de hoy, próxima hora más barata y botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-energie-be/issues).
