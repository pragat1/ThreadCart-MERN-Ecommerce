import React from 'react'
import Title from '../components/Title'
import { assets } from '../assets/assets'
import Newsletter from '../components/Newsletter'

const About = () => {
  return (
    <div>
      <div className='text-2xl text-center pt-8 border-t'>
        <Title text1={'ABOUT'} text2={'US'} />
      </div>

      <div className='my-10 flex flex-col md:flex-row gap-16'>
        <img className='w-full md:max-w-[450px]' src={assets.about_img} alt="" />
        <div className='flex flex-col justify-center gap-6 md:w-2/4 text-gray-600'>
          <p>ThreadCart is a modern fashion destination where quality, comfort, and everyday style come together. We curate versatile pieces that help you express yourself with confidence, whether you are dressing for work, weekends, or special occasions.</p>
          <p>Our collection is selected with attention to fabric, fit, and lasting wearability. We aim to make finding great fashion simple, affordable, and enjoyable for every customer.</p>
          <b className='text-gray-800' >Our Mission</b>
          <p>Our mission is to offer thoughtfully chosen fashion that combines dependable quality, accessible prices, and a seamless shopping experience from discovery to delivery.</p>
        </div>
      </div>


      <div className='text-xl py-4'>
          <Title text1={'WHY'} text2={'CHOOSE US'}/>
      </div>


      <div className='flex flex-col md:flex-row text-sm mb-20'>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Quality Assurance:</b>
          <p className='text-gray-600'>Every product is carefully selected for quality materials, comfortable fit, and durability, so you can shop with confidence.</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Convenience:</b>
          <p className='text-gray-600'>Enjoy easy browsing, secure checkout, flexible payment options, and a smooth delivery experience designed around you.</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-20 flex flex-col gap-5'>
          <b>Exceptional Customer Service:</b>
          <p className='text-gray-600'>Our support team is here to help with orders, sizing, and returns, ensuring clear and friendly assistance whenever you need it.</p>
        </div>
      </div>

      <Newsletter/>

    </div>
  )
}

export default About
