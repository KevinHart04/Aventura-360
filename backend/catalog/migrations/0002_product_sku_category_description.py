from decimal import Decimal

import django.core.validators
from django.db import migrations, models

import catalog.validators


class Migration(migrations.Migration):

    dependencies = [
        ('catalog', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='product',
            name='sku',
            field=models.CharField(blank=True, max_length=7, null=True, unique=True, validators=[catalog.validators.validate_sku], verbose_name='SKU'),
        ),
        migrations.AddField(
            model_name='product',
            name='category',
            field=models.CharField(choices=[('camping', 'Camping'), ('trekking', 'Trekking'), ('alpinismo', 'Alpinismo')], default='', max_length=20, verbose_name='categoría'),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='product',
            name='description',
            field=models.TextField(blank=True, default='', verbose_name='descripción'),
            preserve_default=False,
        ),
        migrations.AlterField(
            model_name='product',
            name='price',
            field=models.DecimalField(decimal_places=2, max_digits=10, validators=[django.core.validators.MinValueValidator(Decimal('0.01'), message='El precio tiene que ser mayor que cero.')], verbose_name='precio'),
        ),
    ]
