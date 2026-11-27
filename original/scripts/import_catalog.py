"""Importador XLSX de solo lectura, sin dependencias externas (Python 3)."""
import argparse
import hashlib
import json
import math
import posixpath
import re
import sys
import unicodedata
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

HEADERS = ['Tienda', 'Categoría', 'Estilo', 'Producto', 'Precio']
NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

def identity_key(values):
    return json.dumps([' '.join(unicodedata.normalize('NFC', str(v)).split()).casefold() for v in values[:4]], ensure_ascii=False, separators=(',', ':'))

def stable_id(values):
    return 'cat-' + hashlib.sha256(identity_key(values).encode('utf-8')).hexdigest()[:20]

def column_number(reference):
    letters = re.match(r'([A-Z]+)', reference).group(1)
    number = 0
    for char in letters:
        number = number * 26 + ord(char) - 64
    return number - 1

def read_xlsx(path, sheet_name='Productos'):
    with ZipFile(path) as archive:
        workbook = ET.fromstring(archive.read('xl/workbook.xml'))
        relationships = {rel.attrib['Id']: rel.attrib['Target'] for rel in ET.fromstring(archive.read('xl/_rels/workbook.xml.rels'))}
        sheet = next((s for s in workbook.findall('s:sheets/s:sheet', NS) if s.attrib['name'] == sheet_name), None)
        if sheet is None:
            raise ValueError(f'No existe la hoja {sheet_name}.')
        target = relationships[sheet.attrib[f'{{{REL_NS}}}id']]
        sheet_path = target.lstrip('/') if target.startswith('/') else posixpath.normpath(posixpath.join('xl', target))
        shared = []
        if 'xl/sharedStrings.xml' in archive.namelist():
            shared = [''.join(node.itertext()) for node in ET.fromstring(archive.read('xl/sharedStrings.xml')).findall('s:si', NS)]
        document = ET.fromstring(archive.read(sheet_path))
        rows = []
        for row in document.findall('s:sheetData/s:row', NS):
            cells = {}
            for cell in row.findall('s:c', NS):
                index = column_number(cell.attrib['r'])
                kind = cell.attrib.get('t', 'n')
                cached = cell.find('s:v', NS)
                raw = cached.text if cached is not None else None
                if kind == 'inlineStr':
                    value = ''.join(node.text or '' for node in cell.findall('s:is//s:t', NS))
                elif kind == 's':
                    value = shared[int(raw)] if raw is not None else None
                elif kind == 'b':
                    value = bool(int(raw or 0))
                elif kind == 'n' and raw is not None:
                    try:
                        value = float(raw)
                    except ValueError:
                        value = raw
                else:
                    value = raw
                if cell.find('s:f', NS) is not None and raw is None:
                    value = '#FORMULA_SIN_VALOR'
                cells[index] = value
            if not any(v not in (None, '') for v in cells.values()):
                continue
            rows.append((int(row.attrib['r']), [cells.get(i) for i in range(max(5, max(cells, default=4) + 1))]))
        return rows

def validate_rows(rows, expected_count=None):
    errors, products, statuses = [], [], []
    if not rows or rows[0][1] != HEADERS:
        return [], {'validRows': 0, 'invalidRows': len(rows), 'errors': [{'row': rows[0][0] if rows else 1, 'field': 'Encabezados', 'message': 'Se requieren exactamente: ' + ', '.join(HEADERS)}], 'rows': []}
    seen = {}
    for row_number, values in rows[1:]:
        row_errors = []
        if len(values) > 5 and any(v not in (None, '') for v in values[5:]):
            row_errors.append({'field': 'Columnas', 'message': 'Hay datos fuera de las cinco columnas fuente.'})
        for index, label in enumerate(HEADERS[:4]):
            if not isinstance(values[index], str) or not values[index].strip():
                row_errors.append({'field': label, 'message': 'El texto es obligatorio.'})
        price = None
        try:
            if isinstance(values[4], bool) or values[4] is None or str(values[4]).strip() == '':
                raise InvalidOperation
            price = Decimal(str(values[4]).strip())
            if not price.is_finite() or price < 0 or not math.isfinite(float(price)):
                raise InvalidOperation
        except (InvalidOperation, ValueError, OverflowError):
            row_errors.append({'field': 'Precio', 'message': 'El precio debe ser numérico, finito y no negativo.'})
        identifier = None
        if not row_errors:
            identifier = stable_id(values)
            if identifier in seen:
                row_errors.append({'field': 'Identidad', 'message': f'Identidad duplicada con la fila {seen[identifier]}; no se importan duplicados silenciosamente.'})
            else:
                seen[identifier] = row_number
        if row_errors:
            errors.extend({'row': row_number, **error} for error in row_errors)
        else:
            source = dict(zip(HEADERS, values[:4] + [float(price)]))
            products.append({'id': identifier, 'sourceRow': row_number, 'source': source})
        statuses.append({'row': row_number, 'id': identifier, 'valid': not row_errors, 'errors': row_errors})
    if expected_count is not None and len(rows) - 1 != expected_count:
        errors.append({'row': None, 'field': 'Cantidad', 'message': f'Se esperaban {expected_count} productos; hay {len(rows) - 1}.'})
    return products, {'validRows': len(products), 'invalidRows': sum(not row['valid'] for row in statuses), 'errors': errors, 'rows': statuses}

def main():
    parser = argparse.ArgumentParser()
    root = Path(__file__).resolve().parents[1]
    parser.add_argument('source', nargs='?', default=str(root.parent / 'catalogo_outfitly_productos_precios.xlsx'))
    parser.add_argument('--expected-count', type=int, default=50)
    parser.add_argument('--output', default=str(root / 'dist/catalogo/fuente.js'))
    parser.add_argument('--report', default=str(root / 'dist/catalogo/validacion.json'))
    args = parser.parse_args()
    source = Path(args.source)
    try:
        rows = read_xlsx(source)
        products, report = validate_rows(rows, args.expected_count)
    except Exception as error:
        products, report = [], {'validRows': 0, 'invalidRows': 0, 'errors': [{'row': None, 'field': 'Archivo', 'message': str(error)}], 'rows': []}
    report.update({'sourceFile': source.name, 'sheet': 'Productos', 'columns': HEADERS, 'currency': 'PEN'})
    if source.is_file():
        report['sourceSha256'] = hashlib.sha256(source.read_bytes()).hexdigest()
    report['sourcePriceTotal'] = float(sum((Decimal(str(p['source']['Precio'])) for p in products), Decimal('0')))
    destination = Path(args.report)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"Filas válidas: {report['validRows']}; inválidas: {report['invalidRows']}; errores: {len(report['errors'])}.")
    if report['errors']:
        for error in report['errors']:
            print(f"Fila {error['row']}: {error['field']}: {error['message']}")
        print('No se reemplazó el catálogo anterior.')
        return 1
    destination = Path(args.output)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text('// Generado por scripts/import_catalog.py. Los cinco campos fuente se conservan.\nexport const sourceCatalog = ' + json.dumps(products, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
    print(f'Catálogo generado: {len(products)} productos. Total referencial: S/ {report["sourcePriceTotal"]:.2f}.')
    return 0

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
