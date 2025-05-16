from flask import Flask, render_template, request, redirect, url_for
from models import Pollutant, Measurement, Alert, WeatherCondition
from db import session
from models import Sensor
from datetime import datetime

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('main.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/sensors')
def sensors_list():
    sensors = session.query(Sensor).order_by(Sensor.sensor_id).all()
    return render_template('sensors_list.html', sensors=sensors)

@app.route('/sensors/add', methods=['GET', 'POST'])
def sensors_add():
    if request.method == 'POST':
        name = request.form['name']
        sensor = Sensor(
            name=name,
            location='SRID=4326;POINT({} {})'.format(
                request.form['lon'], request.form['lat']
            ),
            installation_date=datetime.strptime(request.form['date'], '%Y-%m-%d'),
            status='active'
        )
        session.add(sensor)
        session.commit()
        return redirect(url_for('sensors_list'))
    return render_template('sensors_add.html')

@app.route('/pollutants')
def pollutants_list():
    pollutants = session.query(Pollutant).order_by(Pollutant.name).all()
    return render_template('pollutants_list.html', pollutants=pollutants)

@app.route('/pollutants/add', methods=['POST'])
def pollutants_add():
    name = request.form['name']
    unit = request.form['unit']
    description = request.form.get('description')

    new_pollutant = Pollutant(name=name, unit=unit, description=description)
    session.add(new_pollutant)
    session.commit()
    return redirect(url_for('pollutants_list'))

@app.route('/pollutants/delete/<int:pollutant_id>', methods=['POST'])
def delete_pollutant(pollutant_id):
    pollutant = session.query(Pollutant).filter_by(pollutant_id=pollutant_id).first()
    if pollutant:
        session.delete(pollutant)
        session.commit()
    return redirect(url_for('pollutants_list'))


@app.route('/measurements')
def measurements_list():
    measurements = session.query(Measurement).order_by(Measurement.timestamp.desc()).limit(100).all()
    return render_template('measurements_list.html', measurements=measurements)

@app.route('/alerts')
def alerts_list():
    alerts = session.query(Alert).order_by(Alert.timestamp.desc()).all()
    return render_template('alerts_list.html', alerts=alerts)

@app.route('/weather')
def weather_list():
    weather = session.query(WeatherCondition).order_by(WeatherCondition.timestamp.desc()).limit(100).all()
    return render_template('weather_list.html', weather=weather)
