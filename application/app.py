from flask import Flask, render_template, request, redirect, url_for
from application.db import session
from application.models import Sensor
from datetime import datetime

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('main.html')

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
