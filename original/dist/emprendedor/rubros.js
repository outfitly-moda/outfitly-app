export const brandGroups=Object.freeze({ropa:'Ropa',calzado:'Calzado',accesorios:'Accesorios'});
export const groupsForBrand=brand=>Array.isArray(brand?.categories)?brand.categories:Object.hasOwn(brandGroups,brand?.category)?[brand.category]:[];
export const groupLabel=brand=>groupsForBrand(brand).map(id=>brandGroups[id]).join(' · ')||brand?.categoryLabel||(brand?.category==='moda-mixta'?'Moda y complementos':'Rubros no registrados');
const shoes=['sandalias','zapatillas','mocasines','botines','balerinas','tacones'];
const accessories=['accesorios','bolsos','mochilas','carteras','sombreros','gorros'];
export const categoryGroup=id=>shoes.includes(id)?'calzado':accessories.includes(id)?'accesorios':'ropa';
// A legacy mixed/unspecified brand stays readable; explicit new groups control new publications.
export const categoryAllowed=(brand,id)=>!groupsForBrand(brand).length||groupsForBrand(brand).includes(categoryGroup(id));
