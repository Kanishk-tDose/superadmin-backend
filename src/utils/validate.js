export function requiredFields(obj, fields = []) {
  for (const f of fields) {
    if (obj[f] === undefined || obj[f] === null || obj[f] === '') {
      const err = new Error(`Missing field: ${f}`)
      err.status = 400
      throw err
    }
  }
}