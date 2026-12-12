// Sample cashless network list. Replace with the TPA's empanelled-hospital feed.
export interface Hospital {
  id: string;
  name: string;
  city: string;
  area: string;
  specialty: string;
  address: string;
  pincode: string;
  cashless24x7: boolean;
}

export const HOSPITAL_CITIES = ['Chennai', 'Mumbai', 'Bangalore', 'Hyderabad', 'Delhi NCR'];

export const HOSPITALS: Hospital[] = [
  { id: 'h1', name: 'Apollo Hospitals', city: 'Chennai', area: 'Greams Road', specialty: 'Multi-Specialty', address: '21, Greams Lane, Off Greams Road', pincode: '600006', cashless24x7: true },
  { id: 'h2', name: 'Fortis Malar Hospital', city: 'Chennai', area: 'Adyar', specialty: 'Multi-Specialty', address: '52, 1st Main Road, Gandhi Nagar, Adyar', pincode: '600020', cashless24x7: true },
  { id: 'h3', name: 'MIOT International', city: 'Chennai', area: 'Manapakkam', specialty: 'Multi-Specialty', address: '4/112, Mount Poonamallee Road, Manapakkam', pincode: '600089', cashless24x7: true },
  { id: 'h4', name: 'Kauvery Hospital', city: 'Chennai', area: 'Alwarpet', specialty: 'Multi-Specialty', address: '199, Luz Church Road, Mylapore', pincode: '600004', cashless24x7: false },
  { id: 'h5', name: 'Lilavati Hospital', city: 'Mumbai', area: 'Bandra West', specialty: 'Multi-Specialty', address: 'A-791, Bandra Reclamation, Bandra West', pincode: '400050', cashless24x7: true },
  { id: 'h6', name: 'Kokilaben Dhirubhai Ambani Hospital', city: 'Mumbai', area: 'Andheri West', specialty: 'Multi-Specialty', address: 'Rao Saheb Achutrao Patwardhan Marg, Four Bungalows', pincode: '400053', cashless24x7: true },
  { id: 'h7', name: 'Hinduja Hospital', city: 'Mumbai', area: 'Mahim', specialty: 'Multi-Specialty', address: 'Veer Savarkar Marg, Mahim West', pincode: '400016', cashless24x7: true },
  { id: 'h8', name: 'Manipal Hospital', city: 'Bangalore', area: 'Old Airport Road', specialty: 'Multi-Specialty', address: '98, HAL Old Airport Road, Kodihalli', pincode: '560017', cashless24x7: true },
  { id: 'h9', name: 'Narayana Health City', city: 'Bangalore', area: 'Bommasandra', specialty: 'Cardiac & Multi-Specialty', address: '258/A, Bommasandra Industrial Area, Hosur Road', pincode: '560099', cashless24x7: true },
  { id: 'h10', name: 'Aster CMI Hospital', city: 'Bangalore', area: 'Hebbal', specialty: 'Multi-Specialty', address: '43/2, New Airport Road, Sahakara Nagar', pincode: '560092', cashless24x7: false },
  { id: 'h11', name: 'Yashoda Hospitals', city: 'Hyderabad', area: 'Somajiguda', specialty: 'Multi-Specialty', address: 'Raj Bhavan Road, Somajiguda', pincode: '500082', cashless24x7: true },
  { id: 'h12', name: 'KIMS Hospitals', city: 'Hyderabad', area: 'Secunderabad', specialty: 'Multi-Specialty', address: '1-8-31/1, Minister Road, Secunderabad', pincode: '500003', cashless24x7: true },
  { id: 'h13', name: 'Max Super Speciality Hospital', city: 'Delhi NCR', area: 'Saket', specialty: 'Multi-Specialty', address: '1, 2, Press Enclave Road, Saket', pincode: '110017', cashless24x7: true },
  { id: 'h14', name: 'Medanta – The Medicity', city: 'Delhi NCR', area: 'Gurugram', specialty: 'Multi-Specialty', address: 'CH Baktawar Singh Road, Sector 38, Gurugram', pincode: '122001', cashless24x7: true },
];
