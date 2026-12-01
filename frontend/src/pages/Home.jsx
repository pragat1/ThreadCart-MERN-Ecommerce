import React from 'react'
import Hero from '../components/Hero'
import LatestCollection from '../components/LatestCollection'
import Title from '../components/Title'
import BestSeller from '../components/BestSeller'
import Ourpolicy from '../components/Ourpolicy'

const Home = () => {
  return (
    <div>
      <Hero />
      <LatestCollection/>
      <BestSeller/>
      <Ourpolicy/>
      {/*<Title/>*/}
    </div>
  )
}

export default Home
