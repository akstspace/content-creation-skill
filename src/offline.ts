import { mount } from "./App"
const { doc, gallery } = JSON.parse(document.querySelector("#data")!.textContent!)
mount(doc, gallery)
