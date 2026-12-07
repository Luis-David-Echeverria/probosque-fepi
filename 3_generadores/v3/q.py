import sys, re
from openpyxl import load_workbook
wb = load_workbook('/mnt/user-data/attachments/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/6cd83c60-PROBOSQUE_matriz_trazabilidad.xlsx', read_only=True)
ws = wb['Evidencia']
rows = list(ws.iter_rows(values_only=True))
hdr = rows[0]
mode = sys.argv[1]
if mode == 'ids':
    want = set(sys.argv[2].split(','))
    for r in rows[1:]:
        if r[0] in want:
            print(f"{r[0]} | {r[1]} | {r[3]} | {r[6]} | g{r[7]} pdf{r[8]}\n   H: {r[4]}\n   C: {r[5]}")
elif mode == 'range':
    pre, a, b = sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    for r in rows[1:]:
        if r[0].startswith(pre + '-') and a <= int(r[0].split('-')[1]) <= b:
            print(f"{r[0]} | {r[3][:30]} | {r[6]} | g{r[7]}\n   H: {r[4]}\n   C: {r[5]}")
else:
    pat = re.compile(sys.argv[2], re.I)
    for r in rows[1:]:
        if pat.search(str(r[4])) or pat.search(str(r[5])):
            print(f"{r[0]} | {r[6]} | g{r[7]} | {str(r[4])[:150]}")
