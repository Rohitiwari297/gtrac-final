 
import { View } from '@/app/_components/e-lock/view';
import Layout from '@/app/_components/navigation';
import React from 'react'

interface PageProps {
  params: {
    vehReg: string;
    
  };
}
export default function Page({ params }: PageProps) {
  return (
    <Layout>
        <View vehReg={params.vehReg}  />
    </Layout>
  )
}