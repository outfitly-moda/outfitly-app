import importlib.util
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

module_path = Path(__file__).resolve().parents[1] / 'scripts/import_catalog.py'
spec = importlib.util.spec_from_file_location('import_catalog', module_path)
catalog = importlib.util.module_from_spec(spec)
spec.loader.exec_module(catalog)

class CatalogImportTests(unittest.TestCase):
    def validate(self, *values):
        return catalog.validate_rows([(1, catalog.HEADERS)] + [(index + 2, row) for index, row in enumerate(values)])

    def test_preserves_the_five_fields_and_zero_price(self):
        row = ['Artemisa', 'Blusas', 'Elegante', 'Blusa satinada', 0]
        records, report = self.validate(row)
        self.assertEqual(records[0]['source'], dict(zip(catalog.HEADERS, row)))
        self.assertEqual(report['validRows'], 1)
        self.assertEqual(report['errors'], [])

    def test_identifiers_survive_sorting_and_price_changes(self):
        a = ['Artemisa', 'Blusas', 'Elegante', 'Blusa satinada', 79.9]
        b = ['Ciclo', 'Polos', 'Urbano', 'Polo gráfico', 49.9]
        original, _ = self.validate(a, b)
        updated, _ = self.validate(b, a[:4] + [85])
        self.assertEqual(original[0]['id'], updated[1]['id'])
        self.assertEqual(original[1]['id'], updated[0]['id'])

    def test_duplicates_are_reported_with_both_row_numbers(self):
        a = ['Artemisa', 'Blusas', 'Elegante', 'Blusa satinada', 79.9]
        _, report = self.validate(a, [' artemisa ', 'Blusas', 'ELEGANTE', 'Blusa satinada', 85])
        self.assertEqual(report['invalidRows'], 1)
        self.assertEqual(report['errors'][0]['row'], 3)
        self.assertIn('fila 2', report['errors'][0]['message'])

    def test_all_invalid_rows_and_fields_are_reported(self):
        _, report = self.validate(['', 'Blusas', 'Elegante', 'Blusa', -1], ['Ciclo', 'Polos', 'Urbano', '', 'NaN'], ['Ciclo', 'Polos', 'Urbano', 'Polo', True])
        self.assertEqual(report['validRows'], 0)
        self.assertEqual(report['invalidRows'], 3)
        self.assertEqual({error['row'] for error in report['errors']}, {2,3,4})

    def test_extra_columns_and_wrong_headers_are_not_ignored(self):
        records, report = catalog.validate_rows([(1, catalog.HEADERS + ['Stock'])])
        self.assertEqual(records, [])
        self.assertEqual(report['errors'][0]['field'], 'Encabezados')
        _, report = self.validate(['Ciclo', 'Polos', 'Urbano', 'Polo', 49.9, 'dato extra'])
        self.assertEqual(report['errors'][0]['field'], 'Columnas')

    def test_real_workbook_has_fifty_valid_records(self):
        rows = catalog.read_xlsx(module_path.parents[2] / 'catalogo_outfitly_productos_precios.xlsx')
        records, report = catalog.validate_rows(rows, expected_count=50)
        self.assertEqual(report['errors'], [])
        self.assertEqual(len(records), 50)
        self.assertEqual(len({p['id'] for p in records}), 50)
        self.assertEqual(len({p['source']['Tienda'] for p in records}), 5)

    def test_xlsx_shared_strings_and_formulas_without_cache(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / 'sample.xlsx'
            with ZipFile(path, 'w') as z:
                z.writestr('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Productos" sheetId="1" r:id="rId1"/></sheets></workbook>')
                z.writestr('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
                z.writestr('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Prenda</t></si></sst>')
                z.writestr('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="2"><c r="A2" t="s"><v>0</v></c><c r="E2"><f>SUM(1,2)</f></c></row></sheetData></worksheet>')
            row = catalog.read_xlsx(path)[0][1]
            self.assertEqual(row[0], 'Prenda')
            self.assertEqual(row[4], '#FORMULA_SIN_VALOR')

if __name__ == '__main__':
    unittest.main()
